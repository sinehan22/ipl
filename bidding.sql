-- IPL T20 Bidding/Poll Application Schema
-- Run this in Supabase SQL Editor

-- Match Schedule Table
CREATE TABLE IF NOT EXISTS ipl_schedule_2026 (
    match_no INTEGER PRIMARY KEY,
    match_date DATE NOT NULL,
    match_day VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    home_team VARCHAR(100) NOT NULL,
    away_team VARCHAR(100) NOT NULL,
    venue VARCHAR(100) NOT NULL,
    winner VARCHAR(100) DEFAULT NULL
);

-- App Users Table (for poll login, separate from Supabase auth)
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE
);

-- Polls Table (one poll per match per user)
CREATE TABLE IF NOT EXISTS polls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_no INTEGER NOT NULL REFERENCES ipl_schedule_2026(match_no) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    voted_team VARCHAR(100) NOT NULL,
    voted_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(match_no, user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_polls_match_no ON polls(match_no);
CREATE INDEX IF NOT EXISTS idx_polls_user_id ON polls(user_id);

-- Row Level Security (RLS)
ALTER TABLE ipl_schedule_2026 ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;

-- Allow public read on schedule (we use service role on server)
CREATE POLICY IF NOT EXISTS "Allow service role full access on schedule"
    ON ipl_schedule_2026 FOR ALL USING (true);

CREATE POLICY IF NOT EXISTS "Allow service role full access on app_users"
    ON app_users FOR ALL USING (true);

CREATE POLICY IF NOT EXISTS "Allow service role full access on polls"
    ON polls FOR ALL USING (true);

-- Sample IPL 2026 Schedule Data (can be updated/extended)
INSERT INTO ipl_schedule_2026 (match_no, match_date, match_day, start_time, home_team, away_team, venue) VALUES
(1,  '2026-03-22', 'Sunday',    '19:30:00', 'Royal Challengers Bengaluru', 'Kolkata Knight Riders',    'M. Chinnaswamy Stadium, Bengaluru'),
(2,  '2026-03-23', 'Monday',    '19:30:00', 'Sunrisers Hyderabad',         'Rajasthan Royals',         'Rajiv Gandhi Stadium, Hyderabad'),
(3,  '2026-03-24', 'Tuesday',   '19:30:00', 'Delhi Capitals',              'Lucknow Super Giants',     'Arun Jaitley Stadium, Delhi'),
(4,  '2026-03-25', 'Wednesday', '19:30:00', 'Chennai Super Kings',         'Mumbai Indians',           'MA Chidambaram Stadium, Chennai'),
(5,  '2026-03-26', 'Thursday',  '19:30:00', 'Punjab Kings',                'Gujarat Titans',           'Punjab Cricket Association IS Bindra Stadium, Mohali'),
(6,  '2026-03-27', 'Friday',    '19:30:00', 'Rajasthan Royals',            'Royal Challengers Bengaluru', 'Sawai Mansingh Stadium, Jaipur'),
(7,  '2026-03-28', 'Saturday',  '15:30:00', 'Kolkata Knight Riders',       'Sunrisers Hyderabad',      'Eden Gardens, Kolkata'),
(8,  '2026-03-28', 'Saturday',  '19:30:00', 'Lucknow Super Giants',        'Chennai Super Kings',      'BRSABV Ekana Cricket Stadium, Lucknow'),
(9,  '2026-03-29', 'Sunday',    '15:30:00', 'Gujarat Titans',              'Delhi Capitals',            'Narendra Modi Stadium, Ahmedabad'),
(10, '2026-03-29', 'Sunday',    '19:30:00', 'Mumbai Indians',              'Punjab Kings',              'Wankhede Stadium, Mumbai'),
(11, '2026-03-30', 'Monday',    '19:30:00', 'Royal Challengers Bengaluru', 'Sunrisers Hyderabad',      'M. Chinnaswamy Stadium, Bengaluru'),
(12, '2026-03-31', 'Tuesday',   '19:30:00', 'Rajasthan Royals',            'Kolkata Knight Riders',    'Sawai Mansingh Stadium, Jaipur'),
(13, '2026-04-01', 'Wednesday', '19:30:00', 'Chennai Super Kings',         'Gujarat Titans',           'MA Chidambaram Stadium, Chennai'),
(14, '2026-04-02', 'Thursday',  '19:30:00', 'Delhi Capitals',              'Mumbai Indians',           'Arun Jaitley Stadium, Delhi'),
(15, '2026-04-03', 'Friday',    '19:30:00', 'Lucknow Super Giants',        'Punjab Kings',             'BRSABV Ekana Cricket Stadium, Lucknow'),
(16, '2026-04-04', 'Saturday',  '15:30:00', 'Sunrisers Hyderabad',         'Chennai Super Kings',      'Rajiv Gandhi Stadium, Hyderabad'),
(17, '2026-04-04', 'Saturday',  '19:30:00', 'Kolkata Knight Riders',       'Delhi Capitals',           'Eden Gardens, Kolkata'),
(18, '2026-04-05', 'Sunday',    '15:30:00', 'Gujarat Titans',              'Rajasthan Royals',         'Narendra Modi Stadium, Ahmedabad'),
(19, '2026-04-05', 'Sunday',    '19:30:00', 'Punjab Kings',                'Royal Challengers Bengaluru', 'Punjab Cricket Association IS Bindra Stadium, Mohali'),
(20, '2026-04-06', 'Monday',    '19:30:00', 'Mumbai Indians',              'Lucknow Super Giants',     'Wankhede Stadium, Mumbai'),
(21, '2026-04-07', 'Tuesday',   '19:30:00', 'Rajasthan Royals',            'Delhi Capitals',           'Sawai Mansingh Stadium, Jaipur'),
(22, '2026-04-08', 'Wednesday', '19:30:00', 'Royal Challengers Bengaluru', 'Punjab Kings',             'M. Chinnaswamy Stadium, Bengaluru'),
(23, '2026-04-09', 'Thursday',  '19:30:00', 'Sunrisers Hyderabad',         'Lucknow Super Giants',     'Rajiv Gandhi Stadium, Hyderabad'),
(24, '2026-04-10', 'Friday',    '19:30:00', 'Chennai Super Kings',         'Kolkata Knight Riders',    'MA Chidambaram Stadium, Chennai'),
(25, '2026-04-11', 'Saturday',  '15:30:00', 'Gujarat Titans',              'Mumbai Indians',           'Narendra Modi Stadium, Ahmedabad'),
(26, '2026-04-11', 'Saturday',  '19:30:00', 'Delhi Capitals',              'Rajasthan Royals',         'Arun Jaitley Stadium, Delhi'),
(27, '2026-04-12', 'Sunday',    '15:30:00', 'Punjab Kings',                'Sunrisers Hyderabad',      'Punjab Cricket Association IS Bindra Stadium, Mohali'),
(28, '2026-04-12', 'Sunday',    '19:30:00', 'Lucknow Super Giants',        'Royal Challengers Bengaluru', 'BRSABV Ekana Cricket Stadium, Lucknow'),
(29, '2026-04-13', 'Monday',    '19:30:00', 'Kolkata Knight Riders',       'Gujarat Titans',           'Eden Gardens, Kolkata'),
(30, '2026-04-14', 'Tuesday',   '19:30:00', 'Mumbai Indians',              'Rajasthan Royals',         'Wankhede Stadium, Mumbai')
ON CONFLICT (match_no) DO NOTHING;