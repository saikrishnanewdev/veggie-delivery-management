-- Create service_areas table
CREATE TABLE IF NOT EXISTS service_areas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    pincode VARCHAR(10) NOT NULL,
    place VARCHAR(100) NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create unique constraint on pincode-place combination
CREATE UNIQUE INDEX IF NOT EXISTS service_areas_pincode_place_unique 
ON service_areas (pincode, place);

-- Create index on pincode for faster lookups
CREATE INDEX IF NOT EXISTS service_areas_pincode_idx ON service_areas (pincode);

-- Create index on place for faster searches
CREATE INDEX IF NOT EXISTS service_areas_place_idx ON service_areas (place);

-- Enable RLS
ALTER TABLE service_areas ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access
CREATE POLICY "Anyone can view service areas" ON service_areas
    FOR SELECT USING (true);

-- Create policy to allow authenticated users to insert/update
CREATE POLICY "Authenticated users can modify service areas" ON service_areas
    FOR ALL USING (auth.role() = 'authenticated');

-- Insert initial service area data
INSERT INTO service_areas (pincode, place, city, state) VALUES
    ('533435', 'Rajahmundry', 'Rajahmundry', 'Andhra Pradesh'),
    ('533436', 'Rajahmundry', 'Rajahmundry', 'Andhra Pradesh'),
    ('520001', 'Vijayawada', 'Vijayawada', 'Andhra Pradesh'),
    ('522001', 'Guntur', 'Guntur', 'Andhra Pradesh'),
    ('524001', 'Nellore', 'Nellore', 'Andhra Pradesh'),
    ('530001', 'Visakhapatnam', 'Visakhapatnam', 'Andhra Pradesh'),
    ('515001', 'Anantapur', 'Anantapur', 'Andhra Pradesh'),
    ('518001', 'Kurnool', 'Kurnool', 'Andhra Pradesh'),
    ('516001', 'Kadapa', 'Kadapa', 'Andhra Pradesh'),
    ('517501', 'Tirupati', 'Tirupati', 'Andhra Pradesh')
ON CONFLICT (pincode, place) DO NOTHING;

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_service_areas_updated_at BEFORE UPDATE
    ON service_areas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();