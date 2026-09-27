REVOKE EXECUTE ON FUNCTION public.execute_internal_transfer(text, text, numeric) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.execute_token_swap(text, text, numeric) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.execute_internal_transfer(text, text, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.execute_token_swap(text, text, numeric) TO service_role;