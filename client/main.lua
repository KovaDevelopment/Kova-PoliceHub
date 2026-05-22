local QBCore = nil
if GetResourceState('qb-core') == 'started' then
    QBCore = exports['qb-core']:GetCoreObject()
end

CreateThread(function()
    while not QBCore do
        TriggerEvent('QBCore:GetObject', function(obj) QBCore = obj end)
        Wait(200)
    end
end)

local isOpen = false
local isFocused = false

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

-- Helper to set complete roster visibility and focus states
local function SetRosterState(open, focus)
    isOpen = open
    isFocused = focus
    
    SetNuiFocus(isFocused, isFocused)
    
    SendNUIMessage({
        action = "setState",
        open = isOpen,
        focus = isFocused
    })
end

-- Function to close the roster NUI completely
local function CloseRoster()
    SetRosterState(false, false)
end

-- Function to open/load the roster NUI
local function OpenRoster(focus)
    if not QBCore then return end
    local PlayerData = QBCore.Functions.GetPlayerData()
    if not IsPolice(PlayerData.job) then return end

    QBCore.Functions.TriggerCallback('Kova-Policehub:server:GetRoster', function(roster, selfData)
        SendNUIMessage({
            action = "loadData",
            roster = roster,
            selfData = selfData
        })
        SetRosterState(true, focus)
    end)
end

-- Handle F11 Toggle (Toggles NUI focus when open, opens and focuses when closed)
local function HandleF11Toggle()
    if not QBCore then return end
    local PlayerData = QBCore.Functions.GetPlayerData()
    if not IsPolice(PlayerData.job) then 
        local jobName = (PlayerData and PlayerData.job and PlayerData.job.name) or "unemployed"
        QBCore.Functions.Notify("هذا الأمر مخصص للعساكر فقط! وظيفتك الحالية: " .. jobName, "error", 5000)
        return
    end

    if not isOpen then
        OpenRoster(true)
    else
        SetRosterState(true, not isFocused)
    end
end

-- Handle /phub Command (Toggles complete HUD visibility)
local function HandlePhubToggle()
    if not QBCore then return end
    local PlayerData = QBCore.Functions.GetPlayerData()
    if not IsPolice(PlayerData.job) then 
        local jobName = (PlayerData and PlayerData.job and PlayerData.job.name) or "unemployed"
        QBCore.Functions.Notify("هذا الأمر مخصص للعساكر فقط! وظيفتك الحالية: " .. jobName, "error", 5000)
        return
    end

    if not isOpen then
        OpenRoster(false)
    else
        CloseRoster()
    end
end

-- Keybind Registration (F11 default, customizable in GTA V settings)
RegisterKeyMapping('togglePoliceRoster', 'Toggle Police Roster UI Focus', 'keyboard', Config.ToggleKey)

RegisterCommand('togglePoliceRoster', function()
    HandleF11Toggle()
end, false)

-- Register chat command /phub to toggle roster HUD visibility
RegisterCommand('phub', function()
    HandlePhubToggle()
end, false)

-- Event received when the server updates the roster (real-time updates)
RegisterNetEvent('Kova-Policehub:client:UpdateRoster', function(roster)
    if isOpen then
        SendNUIMessage({
            action = "update",
            roster = roster
        })
    end
end)

-- NUI Callbacks
RegisterNUICallback('close', function(data, cb)
    CloseRoster()
    cb('ok')
end)

RegisterNUICallback('escape', function(data, cb)
    SetRosterState(isOpen, false) -- Remove focus, keep open as HUD
    cb('ok')
end)

RegisterNUICallback('updateCallsign', function(data, cb)
    if data and data.citizenid and data.callsign then
        TriggerServerEvent('Kova-Policehub:server:SetCallsign', data.citizenid, data.callsign)
    end
    cb('ok')
end)

-- Handle player job updates (in case duty toggles or job changes)
RegisterNetEvent('QBCore:Client:OnJobUpdate', function(JobInfo)
    if not IsPolice(JobInfo) and isOpen then
        CloseRoster()
    end
end)

-- Handle player unload
RegisterNetEvent('QBCore:Client:OnPlayerUnload', function()
    if isOpen then
        CloseRoster()
    end
end)
