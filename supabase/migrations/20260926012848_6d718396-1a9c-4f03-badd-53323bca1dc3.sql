CREATE OR REPLACE FUNCTION public.execute_internal_transfer(
  _recipient_address text,
  _token text,
  _amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_sender public.wallets%ROWTYPE;
  v_recipient public.wallets%ROWTYPE;
  v_position record;
  v_remaining numeric := _amount;
  v_available numeric;
  v_reference text := 'transfer-' || gen_random_uuid()::text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  IF _amount IS NULL OR _amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF coalesce(trim(_recipient_address), '') = '' THEN RAISE EXCEPTION 'Recipient is required'; END IF;

  SELECT * INTO v_sender FROM public.wallets WHERE user_id = v_user ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF v_sender.id IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  SELECT * INTO v_recipient FROM public.wallets WHERE wallet_address = trim(_recipient_address) ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF v_recipient.id IS NULL THEN RAISE EXCEPTION 'Recipient is not an internal Crypto Pope wallet'; END IF;
  IF v_recipient.user_id = v_user THEN RAISE EXCEPTION 'You cannot transfer to your own wallet'; END IF;

  SELECT coalesce(sum(qty), 0) INTO v_available
  FROM public.positions
  WHERE wallet_id = v_sender.id AND upper(token) = upper(_token)
  FOR UPDATE;

  IF v_available < _amount THEN RAISE EXCEPTION 'Insufficient % balance', upper(_token); END IF;

  FOR v_position IN
    SELECT id, qty FROM public.positions
    WHERE wallet_id = v_sender.id AND upper(token) = upper(_token)
    ORDER BY acquired_at, id
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining <= 0;
    IF v_position.qty <= v_remaining THEN
      DELETE FROM public.positions WHERE id = v_position.id;
      v_remaining := v_remaining - v_position.qty;
    ELSE
      UPDATE public.positions SET qty = qty - v_remaining WHERE id = v_position.id;
      v_remaining := 0;
    END IF;
  END LOOP;

  INSERT INTO public.positions (wallet_id, token, qty, lot_reference)
  VALUES (v_recipient.id, upper(_token), _amount, v_reference);

  INSERT INTO public.transactions (wallet_id, type, token, amount, status, metadata, created_by)
  VALUES
    (v_sender.id, 'send', upper(_token), _amount, 'completed', jsonb_build_object('recipient', _recipient_address, 'internal', true, 'reference', v_reference), v_user),
    (v_recipient.id, 'receive', upper(_token), _amount, 'completed', jsonb_build_object('sender_wallet', v_sender.id, 'internal', true, 'reference', v_reference), v_user);

  INSERT INTO public.notification_history (user_id, type, title, body, data, read)
  VALUES
    (v_user, 'transfer', 'Transfer sent', format('You sent %s %s.', _amount, upper(_token)), jsonb_build_object('reference', v_reference), false),
    (v_recipient.user_id, 'transfer', 'Transfer received', format('You received %s %s.', _amount, upper(_token)), jsonb_build_object('reference', v_reference), false);

  RETURN jsonb_build_object('success', true, 'reference', v_reference);
END;
$$;

REVOKE ALL ON FUNCTION public.execute_internal_transfer(text, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.execute_internal_transfer(text, text, numeric) TO authenticated;

CREATE OR REPLACE FUNCTION public.execute_token_swap(
  _from_token text,
  _to_token text,
  _from_amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_wallet public.wallets%ROWTYPE;
  v_position record;
  v_remaining numeric := _from_amount;
  v_available numeric;
  v_from_price numeric;
  v_to_price numeric;
  v_to_amount numeric;
  v_reference text := 'swap-' || gen_random_uuid()::text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  IF _from_amount IS NULL OR _from_amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF upper(_from_token) = upper(_to_token) THEN RAISE EXCEPTION 'Choose two different tokens'; END IF;

  SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_user ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF v_wallet.id IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  SELECT price_usd INTO v_from_price FROM public.price_cache WHERE upper(token) = upper(_from_token) ORDER BY price_ts DESC LIMIT 1;
  SELECT price_usd INTO v_to_price FROM public.price_cache WHERE upper(token) = upper(_to_token) ORDER BY price_ts DESC LIMIT 1;
  IF coalesce(v_from_price, 0) <= 0 OR coalesce(v_to_price, 0) <= 0 THEN RAISE EXCEPTION 'Live market price is unavailable'; END IF;

  SELECT coalesce(sum(qty), 0) INTO v_available
  FROM public.positions
  WHERE wallet_id = v_wallet.id AND upper(token) = upper(_from_token)
  FOR UPDATE;
  IF v_available < _from_amount THEN RAISE EXCEPTION 'Insufficient % balance', upper(_from_token); END IF;

  v_to_amount := (_from_amount * v_from_price) / v_to_price;

  FOR v_position IN
    SELECT id, qty FROM public.positions
    WHERE wallet_id = v_wallet.id AND upper(token) = upper(_from_token)
    ORDER BY acquired_at, id
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining <= 0;
    IF v_position.qty <= v_remaining THEN
      DELETE FROM public.positions WHERE id = v_position.id;
      v_remaining := v_remaining - v_position.qty;
    ELSE
      UPDATE public.positions SET qty = qty - v_remaining WHERE id = v_position.id;
      v_remaining := 0;
    END IF;
  END LOOP;

  INSERT INTO public.positions (wallet_id, token, qty, fiat_value_at_purchase, lot_reference)
  VALUES (v_wallet.id, upper(_to_token), v_to_amount, _from_amount * v_from_price, v_reference);

  INSERT INTO public.transactions (wallet_id, type, token, amount, fee, status, metadata, created_by)
  VALUES
    (v_wallet.id, 'trade', upper(_from_token), _from_amount, 0, 'completed', jsonb_build_object('trade_type','swap_out','to_token',upper(_to_token),'reference',v_reference), v_user),
    (v_wallet.id, 'trade', upper(_to_token), v_to_amount, 0, 'completed', jsonb_build_object('trade_type','swap_in','from_token',upper(_from_token),'reference',v_reference), v_user);

  INSERT INTO public.notification_history (user_id, type, title, body, data, read)
  VALUES (v_user, 'trade', 'Swap complete', format('Swapped %s %s for %s %s.', _from_amount, upper(_from_token), round(v_to_amount, 8), upper(_to_token)), jsonb_build_object('reference',v_reference), false);

  RETURN jsonb_build_object('success', true, 'reference', v_reference, 'to_amount', v_to_amount);
END;
$$;

REVOKE ALL ON FUNCTION public.execute_token_swap(text, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.execute_token_swap(text, text, numeric) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_withdrawal_request(
  _user_id uuid,
  _amount numeric,
  _token text,
  _destination text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.wallets%ROWTYPE;
  v_available numeric;
  v_reserved numeric;
  v_withdrawal public.withdrawals%ROWTYPE;
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  SELECT * INTO v_wallet FROM public.wallets WHERE user_id = _user_id ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF v_wallet.id IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  SELECT coalesce(sum(qty), 0) INTO v_available FROM public.positions
  WHERE wallet_id = v_wallet.id AND upper(token) = upper(_token) FOR UPDATE;
  SELECT coalesce(sum(amount), 0) INTO v_reserved FROM public.withdrawals
  WHERE user_id = _user_id AND upper(token) = upper(_token) AND status IN ('pending','processing');

  IF v_available - v_reserved < _amount THEN
    RAISE EXCEPTION 'Insufficient available % balance', upper(_token);
  END IF;

  INSERT INTO public.withdrawals (user_id, amount, token, destination, external_wallet, status, approvals_required, approvals_received)
  VALUES (_user_id, _amount, upper(_token), _destination, _destination, 'pending', 1, 0)
  RETURNING * INTO v_withdrawal;

  INSERT INTO public.transactions (wallet_id, type, token, amount, status, metadata, created_by)
  VALUES (v_wallet.id, 'withdrawal', upper(_token), _amount, 'pending', jsonb_build_object('withdrawal_id',v_withdrawal.id,'destination',_destination,'requires_approval',true), _user_id);

  INSERT INTO public.notification_history (user_id, type, title, body, data, read)
  VALUES (_user_id, 'withdrawal', 'Withdrawal request submitted', format('Your withdrawal request for %s %s is pending approval.', _amount, upper(_token)), jsonb_build_object('withdrawal_id',v_withdrawal.id), false);

  RETURN jsonb_build_object('success', true, 'withdrawal_id', v_withdrawal.id, 'status', 'pending');
END;
$$;

REVOKE ALL ON FUNCTION public.create_withdrawal_request(uuid, numeric, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_withdrawal_request(uuid, numeric, text, text) TO service_role;