create policy "own payments read" on public.kk_payments for select to authenticated using (user_id = auth.uid());
