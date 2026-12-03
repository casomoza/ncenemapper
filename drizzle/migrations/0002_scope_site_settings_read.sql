DROP POLICY IF EXISTS "Site settings are publicly readable" ON public.site_settings;
CREATE POLICY "Public display toggles are readable" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('show_associate_maps_public', 'show_ucr_transfer_maps', 'show_associate_maps'));
CREATE POLICY "Admins can read all site settings" ON public.site_settings
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));