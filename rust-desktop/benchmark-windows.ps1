param(
    [string[]]$Executables = @(),
    [ValidateRange(5,120)][int]$Seconds = 15,
    [ValidateRange(0,120)][int]$SettleSeconds = 20
)
$ErrorActionPreference = 'Stop'
if (!$Executables.Count) {
    $root = Join-Path $PWD 'local-packages\x86_64-pc-windows-msvc'
    $Executables = @((Join-Path $root 'Pocket-Player-Baseline.exe'), (Join-Path $root 'Pocket-Player-Windows-Portable-x64.exe'))
}
function Get-AppTree([int]$RootId) {
    $all = @(Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId)
    $ids = @($RootId)
    do {
        $n = $ids.Count
        $ids = @($ids + @($all | Where-Object { $_.ParentProcessId -in $ids } | Select-Object -ExpandProperty ProcessId) | Sort-Object -Unique)
    } while ($ids.Count -gt $n)
    Get-Process -Id $ids -ErrorAction SilentlyContinue
}
function Get-Usage([int]$RootId) {
    $p = @(Get-AppTree $RootId)
    if (!$p.Count -or $RootId -notin $p.Id) { throw 'Application exited during measurement.' }
    $ids = @($p.Id)
    $private = $null
    try {
        $perf = @(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process -Property IDProcess,WorkingSetPrivate | Where-Object { $_.IDProcess -in $ids })
        if ($perf.Count -eq $p.Count) { $private = ($perf | Measure-Object WorkingSetPrivate -Sum).Sum / 1MB }
    } catch {}
    $cpu = @{}
    foreach ($item in $p) { $cpu[$item.Id] = $item.CPU }
    [pscustomobject]@{
        At = [Diagnostics.Stopwatch]::GetTimestamp()
        Working = ($p | Measure-Object WorkingSet64 -Sum).Sum / 1MB
        PrivateWorking = $private
        PrivateCommit = ($p | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB
        Count = $p.Count
        CPU = $cpu
        Processes = @($p | ForEach-Object { [pscustomobject]@{ Name = $_.ProcessName; WorkingSet_MiB = [Math]::Round($_.WorkingSet64/1MB,2); PrivateCommit_MiB = [Math]::Round($_.PrivateMemorySize64/1MB,2) } })
    }
}
function Measure-Usage([int]$RootId) {
    $samples = @()
    $before = Get-Usage $RootId
    for ($i=0; $i -lt $Seconds; $i++) {
        Start-Sleep -Seconds 1
        $now = Get-Usage $RootId
        $delta = 0.0
        foreach ($procId in $now.CPU.Keys) {
            if ($before.CPU.ContainsKey($procId)) { $delta += [Math]::Max(0, ($now.CPU[$procId] - $before.CPU[$procId])) }
        }
        $elapsed = ($now.At - $before.At) / [double][Diagnostics.Stopwatch]::Frequency
        $samples += [pscustomobject]@{
            Working = $now.Working
            PrivateWorking = $now.PrivateWorking
            PrivateCommit = $now.PrivateCommit
            CPU = 100*$delta/$elapsed/[Environment]::ProcessorCount
            Count = $now.Count
        }
        $before = $now
    }
    $valid = @($samples | Where-Object { $null -ne $_.PrivateWorking })
    [pscustomobject]@{
        WorkingSet_MiB = [Math]::Round(($samples | Measure-Object Working -Average).Average,2)
        PrivateWorkingSet_MiB = if ($valid.Count) { [Math]::Round(($valid | Measure-Object PrivateWorking -Average).Average,2) } else { 'Unavailable' }
        PrivateCommit_MiB = [Math]::Round(($samples | Measure-Object PrivateCommit -Average).Average,2)
        CPU_Percent = [Math]::Round(($samples | Measure-Object CPU -Average).Average,3)
        MeanProcessCount = [Math]::Round(($samples | Measure-Object Count -Average).Average,1)
        ProcessSnapshot = @($now.Processes)
    }
}
function Invoke-PlayButton([Diagnostics.Process]$App) {
    try {
        Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
        $App.Refresh()
        if (!$App.MainWindowHandle) { return $false }
        $window = [Windows.Automation.AutomationElement]::FromHandle($App.MainWindowHandle)
        $name = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::NameProperty,'Play')
        $type = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ControlTypeProperty,[Windows.Automation.ControlType]::Button)
        $condition = New-Object Windows.Automation.AndCondition($name,$type)
        $button = $window.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)
        if (!$button) { return $false }
        $pattern = $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern)
        $pattern.Invoke()
        return $true
    } catch { return $false }
}
foreach ($exe in $Executables) {
    if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Executable missing: $exe" }
}
$results = @()
foreach ($exe in $Executables) {
    $fullPath = (Resolve-Path -LiteralPath $exe).Path
    $name = Split-Path $fullPath -Leaf
    Write-Host ''
    Write-Host "Benchmarking $name"
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $app = Start-Process -FilePath $fullPath -PassThru
    try {
        do {
            Start-Sleep -Milliseconds 50
            $app.Refresh()
            if ($app.HasExited) { throw 'Application exited before showing a window.' }
        } until ($app.MainWindowHandle -ne 0 -or $timer.Elapsed.TotalSeconds -ge 60)
        $timer.Stop()
        if (!$app.MainWindowHandle) { throw 'Application window not detected.' }
        $startup = [Math]::Round($timer.Elapsed.TotalSeconds,3)
        Write-Host "Window appeared in $startup seconds. Settling library for $SettleSeconds seconds."
        Start-Sleep -Seconds $SettleSeconds
        Write-Host 'Measuring idle usage...'
        $idle = Measure-Usage $app.Id
        if (!(Invoke-PlayButton $app)) {
            Read-Host 'Automatic Play button unavailable. Start a song, return here and press Enter' | Out-Null
        } else {
            Write-Host 'Playback button invoked. Confirm music is audible; if not, start a track.'
        }
        Start-Sleep -Seconds 5
        Write-Host 'Measuring playback usage...'
        $playing = Measure-Usage $app.Id
        Write-Host 'Idle process breakdown (last sample):'
        $idle.ProcessSnapshot | Sort-Object WorkingSet_MiB -Descending | Format-Table -AutoSize | Out-Host
        Write-Host 'Playback process breakdown (last sample):'
        $playing.ProcessSnapshot | Sort-Object WorkingSet_MiB -Descending | Format-Table -AutoSize | Out-Host
        $results += [pscustomobject]@{
            Executable = $name
            Size_MiB = [Math]::Round((Get-Item -LiteralPath $fullPath).Length/1MB,2)
            Startup_Seconds = $startup
            Idle_WorkingSet_MiB = $idle.WorkingSet_MiB
            Idle_PrivateWorkingSet_MiB = $idle.PrivateWorkingSet_MiB
            Idle_PrivateCommit_MiB = $idle.PrivateCommit_MiB
            Idle_CPU_Percent = $idle.CPU_Percent
            Playback_WorkingSet_MiB = $playing.WorkingSet_MiB
            Playback_PrivateWorkingSet_MiB = $playing.PrivateWorkingSet_MiB
            Playback_PrivateCommit_MiB = $playing.PrivateCommit_MiB
            Playback_CPU_Percent = $playing.CPU_Percent
            Idle_ProcessCount = $idle.MeanProcessCount
            Playback_ProcessCount = $playing.MeanProcessCount
        }
    } finally {
        $app.Refresh()
        if (!$app.HasExited) {
            [void]$app.CloseMainWindow()
            if (!$app.WaitForExit(10000)) {
                Write-Warning 'Close Pocket Player before continuing.'
                Read-Host 'Press Enter when closed' | Out-Null
                $app.Refresh()
                if (!$app.HasExited) { throw 'Application still open; benchmark stopped.' }
            }
        }
        Start-Sleep -Seconds 3
    }
}
$results | Format-List
$report = Join-Path $PWD 'benchmark-results.json'
$results | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $report -Encoding UTF8
Write-Host "Report: $report"
