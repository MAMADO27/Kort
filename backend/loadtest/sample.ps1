param([string]$Redis, [int]$Seconds = 2, [string]$Out = "loadtest/resources.csv")

"time,system_cpu_pct,free_ram_mb,postgres_mb,redis_cpu_pct,redis_mem" | Set-Content $Out
while ($true) {
  $cpu = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime
  $free = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
  $pg = [int]((Get-Process postgres -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum / 1MB)
  $stats = (docker stats $Redis --no-stream --format "{{.CPUPerc}};{{.MemUsage}}") -split ';'
  $redisCpu = $stats[0] -replace '%', ''
  $redisMem = ($stats[1] -split ' / ')[0]
  $line = "{0},{1},{2},{3},{4},{5}" -f (Get-Date -Format HH:mm:ss), $cpu, $free, $pg, $redisCpu, $redisMem
  Add-Content $Out $line
  Write-Host $line
  Start-Sleep -Seconds $Seconds
}