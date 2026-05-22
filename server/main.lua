local QBCore = nil
if GetResourceState('qb-core') == 'started' then
    QBCore = exports['qb-core']:GetCoreObject()
end

if not QBCore then
    TriggerEvent('QBCore:GetObject', function(obj) QBCore = obj end)
end

-- Function to check if a job is a police job
local function IsPolice(job)
    if not job then return false end
    if Config.CheckByJobType and job.type == 'leo' then
        return true
    end
    if Config.PoliceJobs[job.name] then
        return true
    end
    return false
end

-- Helper function to generate the roster data
local function GetPoliceRoster()
    local roster = {}
    local players = QBCore.Functions.GetQBPlayers()
    
    for _, targetPlayer in pairs(players) do
        if targetPlayer and IsPolice(targetPlayer.PlayerData.job) then
            local src = targetPlayer.PlayerData.source
            local radioChannel = 0
            
            -- Attempt to get radio channel from pma-voice state bag
            local plyState = Player(src).state
            if plyState and plyState.radioChannel then
                radioChannel = plyState.radioChannel
            end
            
            table.insert(roster, {
                citizenid = targetPlayer.PlayerData.citizenid,
                source = src,
                name = targetPlayer.PlayerData.charinfo.firstname .. " " .. targetPlayer.PlayerData.charinfo.lastname,
                rankName = targetPlayer.PlayerData.job.grade.name,
                rankLevel = targetPlayer.PlayerData.job.grade.level,
                onduty = targetPlayer.PlayerData.job.onduty,
                callsign = targetPlayer.PlayerData.metadata['callsign'] or "N/A",
                radio = radioChannel
            })
        end
    end
    
    -- Sort roster: highest grade level first
    table.sort(roster, function(a, b)
        if a.rankLevel == b.rankLevel then
            return a.name < b.name
        end
        return a.rankLevel > b.rankLevel
    end)
    
    return roster
end

-- Broadcast updated roster to all online police officers
local function BroadcastRosterUpdate()
    local roster = GetPoliceRoster()
    local players = QBCore.Functions.GetQBPlayers()
    for _, targetPlayer in pairs(players) do
        if targetPlayer and IsPolice(targetPlayer.PlayerData.job) then
            TriggerClientEvent('Kova-Policehub:client:UpdateRoster', targetPlayer.PlayerData.source, roster)
        end
    end
end

-- Callback to retrieve initial roster and self data
QBCore.Functions.CreateCallback('Kova-Policehub:server:GetRoster', function(source, cb)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({}, {}) end
    
    local roster = GetPoliceRoster()
    local isSupervisor = Player.PlayerData.job.grade.level >= Config.SupervisorGradeLevel
    
    local selfData = {
        citizenid = Player.PlayerData.citizenid,
        name = Player.PlayerData.charinfo.firstname .. " " .. Player.PlayerData.charinfo.lastname,
        callsign = Player.PlayerData.metadata['callsign'] or "",
        isSupervisor = isSupervisor
    }
    
    cb(roster, selfData)
end)

-- Event to update callsign
RegisterNetEvent('Kova-Policehub:server:SetCallsign', function(targetCitizenId, newCallsign)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return end
    
    local isSelf = (Player.PlayerData.citizenid == targetCitizenId)
    local isSupervisor = (Player.PlayerData.job.grade.level >= Config.SupervisorGradeLevel)
    
    if (isSelf and Config.AllowSelfCallsignChange) or (isSupervisor and Config.AllowSupervisorCallsignChange) then
        local TargetPlayer = QBCore.Functions.GetPlayerByCitizenId(targetCitizenId)
        if TargetPlayer then
            TargetPlayer.Functions.SetMetaData('callsign', newCallsign)
            TriggerClientEvent('QBCore:Notify', TargetPlayer.PlayerData.source, "تم تحديث رمزك العسكري إلى: " .. newCallsign, "success")
            if not isSelf then
                TriggerClientEvent('QBCore:Notify', src, "تم تحديث الرمز العسكري بنجاح", "success")
            end
            BroadcastRosterUpdate()
        else
            TriggerClientEvent('QBCore:Notify', src, "العسكري غير متصل", "error")
        end
    else
        TriggerClientEvent('QBCore:Notify', src, "ليس لديك الصلاحية لتعديل الرمز العسكري", "error")
    end
end)

-- Listeners for events that warrant a roster refresh
RegisterNetEvent('QBCore:Server:OnJobUpdate', function(source, job)
    BroadcastRosterUpdate()
end)

RegisterNetEvent('QBCore:Server:OnPlayerDutyUpdate', function(source, onDuty)
    BroadcastRosterUpdate()
end)

RegisterNetEvent('QBCore:Server:OnPlayerLoaded', function(Player)
    if Player and IsPolice(Player.PlayerData.job) then
        BroadcastRosterUpdate()
    end
end)

AddEventHandler('playerDropped', function()
    -- Wait briefly for QBCore player object to be cleaned up
    SetTimeout(1000, function()
        BroadcastRosterUpdate()
    end)
end)

-- Listen for radio channel state changes (real-time updates)
AddStateBagChangeHandler("radioChannel", nil, function(bagName, key, value, _unused, replicated)
    local playerId = tonumber(bagName:match("player:(%d+)"))
    if playerId then
        SetTimeout(200, function()
            local targetPlayer = QBCore.Functions.GetPlayer(playerId)
            if targetPlayer and IsPolice(targetPlayer.PlayerData.job) then
                BroadcastRosterUpdate()
            end
        end)
    end
end)
