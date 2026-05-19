-- Rebow Affiliate Hub - Database Schema

-- 1. PROFILES Table (Extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-only profiles access" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Allow individual profile update" 
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 2. SITE SETTINGS Table (Tenant Branding & Theme config)
CREATE TABLE IF NOT EXISTS public.site_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    site_name TEXT DEFAULT 'Rebow Affiliate' NOT NULL,
    logo_url TEXT,
    favicon_url TEXT,
    primary_color TEXT DEFAULT '#2563eb' NOT NULL,
    secondary_color TEXT DEFAULT '#1e293b' NOT NULL,
    dark_mode BOOLEAN DEFAULT true NOT NULL,
    footer_text TEXT DEFAULT '© 2026 Rebow Affiliate Hub. Todos os direitos reservados.' NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public site settings read access" 
    ON public.site_settings FOR SELECT USING (true);

CREATE POLICY "Allow users to manage their own site settings" 
    ON public.site_settings FOR ALL USING (auth.uid() = user_id);

-- 3. PLATFORMS Table (Affiliate Networks Supported)
CREATE TABLE IF NOT EXISTS public.platforms (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    base_url TEXT NOT NULL,
    tracking_parameter TEXT NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.platforms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public platforms read access" 
    ON public.platforms FOR SELECT USING (true);

CREATE POLICY "Allow only admin full access to platforms" 
    ON public.platforms FOR ALL USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
    );

-- 4. AFFILIATE ACCOUNTS Table (User Credentials for Platforms)
CREATE TABLE IF NOT EXISTS public.affiliate_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    platform_id UUID REFERENCES public.platforms(id) ON DELETE CASCADE NOT NULL,
    tracking_code TEXT NOT NULL,
    api_url TEXT,
    client_id TEXT,
    client_secret TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, platform_id)
);

ALTER TABLE public.affiliate_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to manage their own affiliate accounts" 
    ON public.affiliate_accounts FOR ALL USING (auth.uid() = user_id);

-- 5. SUBSCRIPTIONS Table (User SaaS Plans)
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    plan_name TEXT DEFAULT 'Free' NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'canceled', 'past_due')) NOT NULL,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to view their own subscription" 
    ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);

-- 6. COUPONS Table (Platform-wide or custom user coupons)
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    platform_id UUID REFERENCES public.platforms(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    code TEXT NOT NULL,
    discount TEXT,
    url TEXT NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public coupons read access" 
    ON public.coupons FOR SELECT USING (true);

CREATE POLICY "Allow users to manage their own coupons" 
    ON public.coupons FOR ALL USING (auth.uid() = user_id);

-- 7. GENERATED LINKS Table (Tracking generated and clicked links)
CREATE TABLE IF NOT EXISTS public.generated_links (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    platform_id UUID REFERENCES public.platforms(id) ON DELETE CASCADE NOT NULL,
    original_url TEXT NOT NULL,
    affiliate_url TEXT NOT NULL,
    clicks INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.generated_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to generated links (for click updates)" 
    ON public.generated_links FOR SELECT USING (true);

CREATE POLICY "Allow users to manage their generated links" 
    ON public.generated_links FOR ALL USING (auth.uid() = user_id);


-- AUTOMATION TRIGGERS

-- Trigger to automatically create a profile and default site settings/subscription when a user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_slug TEXT;
BEGIN
    -- Create profile
    INSERT INTO public.profiles (id, email, role)
    VALUES (new.id, new.email, 'user');

    -- Generate a unique slug based on email username or random string
    new_slug := split_part(new.email, '@', 1) || '-' || substr(md5(random()::text), 1, 4);

    -- Create default site settings
    INSERT INTO public.site_settings (user_id, slug, site_name)
    VALUES (new.id, new_slug, 'Hub de ' || split_part(new.email, '@', 1));

    -- Create default free subscription
    INSERT INTO public.subscriptions (user_id, plan_name, status)
    VALUES (new.id, 'Free', 'active');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- SEED DEFAULT PLATFORMS
INSERT INTO public.platforms (name, base_url, tracking_parameter, logo_url)
VALUES 
  ('Mercado Livre', 'mercadolivre.com.br', 'source', 'https://upload.wikimedia.org/wikipedia/commons/1/1b/MercadoLibre_logo.svg'),
  ('Shopee', 'shopee.com.br', 'ref', 'https://upload.wikimedia.org/wikipedia/commons/f/fe/Shopee.svg'),
  ('Amazon', 'amazon.com.br', 'tag', 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg'),
  ('AliExpress', 'aliexpress.com', 'ref', 'https://upload.wikimedia.org/wikipedia/commons/3/30/AliExpress_logo.svg'),
  ('Magalu', 'magazineluiza.com.br', 'ref', 'https://upload.wikimedia.org/wikipedia/commons/d/da/Logo_Magazine_Luiza.svg')
ON CONFLICT (name) DO NOTHING;
