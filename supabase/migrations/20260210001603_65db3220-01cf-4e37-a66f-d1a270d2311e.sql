
-- Clean any remaining demo transactions that have no created_by
DELETE FROM public.transactions WHERE created_by IS NULL AND status = 'completed';
