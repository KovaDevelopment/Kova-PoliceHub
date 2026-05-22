Config = {}

-- Key to toggle the roster UI
Config.ToggleKey = 'F11'

-- Allowed jobs to see and be in the roster
Config.PoliceJobs = {
    ['police'] = true,
    ['sheriff'] = true,
    ['bcso'] = true,
    ['sasp'] = true
}

-- Check by job type instead of name (if true, will match any job where PlayerData.job.type == 'leo')
Config.CheckByJobType = true

-- Allow players to change their own callsign via UI
Config.AllowSelfCallsignChange = true

-- Allow supervisors to change other officers' callsigns
Config.AllowSupervisorCallsignChange = true

-- Grade level required to be considered a supervisor (for changing other players' callsigns/badge numbers)
Config.SupervisorGradeLevel = 3
