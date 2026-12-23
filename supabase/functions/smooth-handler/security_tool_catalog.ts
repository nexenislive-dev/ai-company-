/**
 * Curated metadata index for A-poc RedTeam-Tools and BlueTeam-Tools README catalogues.
 * Names/descriptions/anchors only. No upstream implementation code is copied or executed.
 * Keep adapter execution separate from catalogue discovery and require authorization.
 */
export const SECURITY_TOOL_CATALOG = {
  "version": 1,
  "generated_at": "2026-12-23",
  "counts": {
    "red_team_entries": 152,
    "red_team_tools": 133,
    "red_team_tips": 19,
    "blue_team_entries": 75,
    "blue_team_tools": 70,
    "blue_team_tips": 5
  },
  "sources": [
    {
      "repository": "A-poc/RedTeam-Tools",
      "url": "https://github.com/A-poc/RedTeam-Tools",
      "license": "NOASSERTION",
      "reuse": "metadata-only; no source code copied"
    },
    {
      "repository": "A-poc/BlueTeam-Tools",
      "url": "https://github.com/A-poc/BlueTeam-Tools",
      "license": "NOASSERTION",
      "reuse": "metadata-only; no source code copied"
    }
  ],
  "execution_policy": {
    "default": "catalogue_reference_only",
    "authorized_scope": "Only systems owned by the user or with explicit written authorization may be assessed.",
    "blocked_categories": "Initial access, exploit execution, persistence, privilege escalation, defense evasion, credential theft, lateral movement, command-and-control, exfiltration, destructive impact, phishing and malware delivery are not executable.",
    "built_in_adapters": [
      {
        "id": "tools.search",
        "purpose": "Public web/search research; not target scanning."
      },
      {
        "id": "tools.scrape",
        "purpose": "Fetch public HTTP(S) HTML/text with SSRF and redirect checks."
      },
      {
        "id": "website.audit",
        "purpose": "Passive review of fetched public page content; no exploitation."
      },
      {
        "id": "security.audit",
        "purpose": "Defensive static code review."
      },
      {
        "id": "bugs.hunt",
        "purpose": "Static code bug review and separately submitted test snippet execution."
      },
      {
        "id": "mobile.audit",
        "purpose": "Static APK archive/DEX string inspection; no dynamic malware verdict."
      }
    ]
  },
  "catalogs": [
    {
      "id": "red-team",
      "source": "A-poc/RedTeam-Tools",
      "categories": [
        {
          "category": "Red Team Tips",
          "declared": "19 tips",
          "entry_type": "tips",
          "tools": [
            {
              "name": "Improved HTML smuggling with mouse move eventlistener",
              "description": "@pr0xylife",
              "slug": "improved-html-smuggling-with-mouse-move-eventlistener",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#improved-html-smuggling-with-mouse-move-eventlistener"
            },
            {
              "name": "Google translate for phishing",
              "description": "@malmoeb",
              "slug": "google-translate-for-phishing",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#google-translate-for-phishing"
            },
            {
              "name": "Hiding the local admin account",
              "description": "@Alh4zr3d",
              "slug": "hiding-the-local-admin-account",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#hiding-the-local-admin-account"
            },
            {
              "name": "Cripple windows defender by deleting signatures",
              "description": "@Alh4zr3d",
              "slug": "cripple-windows-defender-by-deleting-signatures",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#cripple-windows-defender-by-deleting-signatures"
            },
            {
              "name": "Enable multiple RDP sessions per user",
              "description": "@Alh4zr3d",
              "slug": "enable-multiple-rdp-sessions-per-user",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#enable-multiple-rdp-sessions-per-user"
            },
            {
              "name": "Sysinternals PsExec.exe local alternative",
              "description": "@GuhnooPlusLinux",
              "slug": "sysinternals-psexecexe-local-alternative",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sysinternals-psexecexe-local-alternative"
            },
            {
              "name": "Live off the land port scanner",
              "description": "@Alh4zr3d",
              "slug": "live-off-the-land-port-scanner",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#live-off-the-land-port-scanner"
            },
            {
              "name": "Proxy aware PowerShell DownloadString",
              "description": "@Alh4zr3d",
              "slug": "proxy-aware-powershell-downloadstring",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#proxy-aware-powershell-downloadstring"
            },
            {
              "name": "Looking for internal endpoints in browser bookmarks",
              "description": "@Alh4zr3d",
              "slug": "looking-for-internal-endpoints-in-browser-bookmarks",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#looking-for-internal-endpoints-in-browser-bookmarks"
            },
            {
              "name": "Query DNS records for enumeration",
              "description": "@Alh4zr3d",
              "slug": "query-dns-records-for-enumeration",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#query-dns-records-for-enumeration"
            },
            {
              "name": "Unquoted service paths without PowerUp",
              "description": "@Alh4zr3d",
              "slug": "unquoted-service-paths-without-powerup",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#unquoted-service-paths-without-powerup"
            },
            {
              "name": "Bypass a disabled command prompt with /k",
              "description": "Martin Sohn Christensen",
              "slug": "bypass-a-disabled-command-prompt-with-k",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#bypass-a-disabled-command-prompt-with-k"
            },
            {
              "name": "Stop windows defender deleting mimikatz.exe",
              "description": "@GuhnooPlusLinux",
              "slug": "stop-windows-defender-deleting-mimikatzexe",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#stop-windows-defender-deleting-mimikatzexe"
            },
            {
              "name": "Check if you are in a virtual machine",
              "description": "@dmcxblue",
              "slug": "check-if-you-are-in-a-virtual-machine",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#check-if-you-are-in-a-virtual-machine"
            },
            {
              "name": "Enumerate AppLocker rules",
              "description": "@Alh4zr3d",
              "slug": "enumerate-applocker-rules",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#enumerate-applocker-rules"
            },
            {
              "name": "CMD shortcut with 6 pixels via mspaint",
              "description": "PenTestPartners",
              "slug": "cmd-shortcut-with-6-pixels-via-mspaint",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#cmd-shortcut-with-6-pixels-via-mspaint"
            },
            {
              "name": "Link spoofing with PreventDefault JavaScript method",
              "description": "",
              "slug": "link-spoofing-with-preventdefault-javascript-method",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#link-spoofing-with-preventdefault-javascript-method"
            },
            {
              "name": "Check SMB firewall rules with Responder",
              "description": "@malmoeb",
              "slug": "check-smb-firewall-rules-with-responder",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#check-smb-firewall-rules-with-responder"
            },
            {
              "name": "Disable AV with SysInternals PsSuspend",
              "description": "@0gtweet",
              "slug": "disable-av-with-sysinternals-pssuspend",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#disable-av-with-sysinternals-pssuspend"
            }
          ],
          "policy": "reference_only"
        },
        {
          "category": "Reconnaissance",
          "declared": "24 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "spiderfoot",
              "description": "Automated OSINT and attack surface mapping",
              "slug": "spiderfoot",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#spiderfoot"
            },
            {
              "name": "reconftw",
              "description": "Automated subdomain and vulnerability recon tool",
              "slug": "reconftw",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#reconftw"
            },
            {
              "name": "subzy",
              "description": "Subdomain takeover vulnerability checker",
              "slug": "subzy",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#subzy"
            },
            {
              "name": "smtp-user-enum",
              "description": "SMTP user enumeration",
              "slug": "smtp-user-enum",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#smtp-user-enum"
            },
            {
              "name": "crt.sh -> httprobe -> EyeWitness",
              "description": "Automated domain screenshotting",
              "slug": "crtsh---httprobe---eyewitness",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#crtsh---httprobe---eyewitness"
            },
            {
              "name": "jsendpoints",
              "description": "Extract page DOM links",
              "slug": "jsendpoints",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#jsendpoints"
            },
            {
              "name": "nuclei",
              "description": "Vulnerability scanner",
              "slug": "nuclei",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#nuclei"
            },
            {
              "name": "certSniff",
              "description": "Certificate transparency log keyword sniffer",
              "slug": "certsniff",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#certsniff"
            },
            {
              "name": "gobuster",
              "description": "Website path brute force",
              "slug": "gobuster",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#gobuster"
            },
            {
              "name": "feroxbuster",
              "description": "Fast content discovery tool written in Rust",
              "slug": "feroxbuster",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#feroxbuster"
            },
            {
              "name": "CloudBrute",
              "description": "Cloud infrastructure brute force",
              "slug": "cloudbrute",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#cloudbrute"
            },
            {
              "name": "dnsrecon",
              "description": "Enumerate DNS records",
              "slug": "dnsrecon",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#dnsrecon"
            },
            {
              "name": "Shodan.io",
              "description": "Public facing system knowledge base",
              "slug": "shodanio",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#shodanio"
            },
            {
              "name": "AORT (All in One Recon Tool)",
              "description": "Subdomain enumeration",
              "slug": "aort",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#aort"
            },
            {
              "name": "spoofcheck",
              "description": "SPF/DMARC record checker",
              "slug": "spoofcheck",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#spoofcheck"
            },
            {
              "name": "AWSBucketDump",
              "description": "S3 bucket enumeration",
              "slug": "awsbucketdump",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#awsbucketdump"
            },
            {
              "name": "GitHarvester",
              "description": "GitHub credential searcher",
              "slug": "githarvester",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#githarvester"
            },
            {
              "name": "truffleHog",
              "description": "GitHub credential scanner",
              "slug": "trufflehog",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#trufflehog"
            },
            {
              "name": "Dismap",
              "description": "Asset discovery/identification",
              "slug": "dismap",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#dismap"
            },
            {
              "name": "enum4linux",
              "description": "Windows/samba enumeration",
              "slug": "enum4linux",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#enum4linux"
            },
            {
              "name": "skanuvaty",
              "description": "Dangerously fast dns/network/port scanner",
              "slug": "skanuvaty",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#skanuvaty"
            },
            {
              "name": "Metabigor",
              "description": "OSINT tool without API",
              "slug": "metabigor",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#metabigor"
            },
            {
              "name": "Gitrob",
              "description": "GitHub sensitive information scanner",
              "slug": "gitrob",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#gitrob"
            },
            {
              "name": "gowitness",
              "description": "Web screenshot utility using Chrome Headless",
              "slug": "gowitness",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#gowitness"
            }
          ],
          "policy": "authorized_reference_only"
        },
        {
          "category": "Resource Development",
          "declared": "12 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "remoteinjector",
              "description": "Inject remote template link into word document",
              "slug": "remoteinjector",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#remoteinjector"
            },
            {
              "name": "Chimera",
              "description": "PowerShell obfuscation",
              "slug": "chimera",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#chimera"
            },
            {
              "name": "msfvenom",
              "description": "Payload creation",
              "slug": "msfvenom",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#msfvenom"
            },
            {
              "name": "Shellter",
              "description": "Dynamic shellcode injection tool",
              "slug": "shellter",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#shellter"
            },
            {
              "name": "Freeze",
              "description": "Payload creation (circumventing EDR)",
              "slug": "freeze",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#freeze"
            },
            {
              "name": "WordSteal",
              "description": "Steal NTML hashes with Microsoft Word",
              "slug": "wordsteal",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#wordsteal"
            },
            {
              "name": "NTAPI Undocumented Functions",
              "description": "Windows NT Kernel, Native API and drivers",
              "slug": "ntapi-undocumented-functions",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#ntapi-undocumented-functions"
            },
            {
              "name": "Kernel Callback Functions",
              "description": "Undocumented Windows APIs",
              "slug": "kernel-callback-functions",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#kernel-callback-functions"
            },
            {
              "name": "OffensiveVBA",
              "description": "Office macro code execution and evasion techniques",
              "slug": "offensivevba",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#offensivevba"
            },
            {
              "name": "WSH",
              "description": "Wsh payload",
              "slug": "wsh",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#wsh"
            },
            {
              "name": "HTA",
              "description": "Hta payload",
              "slug": "hta",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#hta"
            },
            {
              "name": "VBA",
              "description": "Vba payload",
              "slug": "vba",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#vba"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Initial Access",
          "declared": "10 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "CredMaster",
              "description": "CredKing password spraying tool",
              "slug": "credmaster",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#credmaster"
            },
            {
              "name": "TREVORspray",
              "description": "Password sprayer with threading",
              "slug": "trevorspray",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#trevorspray"
            },
            {
              "name": "evilqr",
              "description": "QRLJacking phishing PoC",
              "slug": "evilqr",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#evilqr"
            },
            {
              "name": "CUPP",
              "description": "Common User Passwords Profiler (CUPP)",
              "slug": "cupp",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#cupp"
            },
            {
              "name": "Bash Bunny",
              "description": "USB attack tool",
              "slug": "bash-bunny",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#bash-bunny"
            },
            {
              "name": "EvilGoPhish",
              "description": "Phishing campaign framework",
              "slug": "evilgophish",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#evilgophish"
            },
            {
              "name": "The Social-Engineer Toolkit",
              "description": "Phishing campaign framework",
              "slug": "social-engineer-toolkit-set",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#social-engineer-toolkit-set"
            },
            {
              "name": "Hydra",
              "description": "Brute force tool",
              "slug": "hydra",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#hydra"
            },
            {
              "name": "SquarePhish",
              "description": "OAuth/QR code phishing framework",
              "slug": "squarephish",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#squarephish"
            },
            {
              "name": "King Phisher",
              "description": "Phishing campaign framework",
              "slug": "king-phisher",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#king-phisher"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Execution",
          "declared": "13 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Responder",
              "description": "LLMNR, NBT-NS and MDNS poisoner",
              "slug": "responder",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#responder"
            },
            {
              "name": "secretsdump",
              "description": "Remote hash dumper",
              "slug": "secretsdump",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#secretsdump"
            },
            {
              "name": "evil-winrm",
              "description": "WinRM shell",
              "slug": "evil-winrm",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#evil-winrm"
            },
            {
              "name": "Donut",
              "description": "In-memory .NET execution",
              "slug": "donut",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#donut"
            },
            {
              "name": "Macro_pack",
              "description": "Macro obfuscation",
              "slug": "macro_pack",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#macro_pack"
            },
            {
              "name": "PowerSploit",
              "description": "PowerShell script suite",
              "slug": "powersploit",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#powersploit"
            },
            {
              "name": "Rubeus",
              "description": "Active directory hack tool",
              "slug": "rubeus",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#rubeus"
            },
            {
              "name": "SharpUp",
              "description": "Windows vulnerability identifier",
              "slug": "sharpup",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sharpup"
            },
            {
              "name": "SQLRecon",
              "description": "Offensive MS-SQL toolkit",
              "slug": "sqlrecon",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sqlrecon"
            },
            {
              "name": "UltimateAppLockerByPassList",
              "description": "Common AppLocker Bypass Techniques",
              "slug": "ultimateapplockerbypasslist",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#ultimateapplockerbypasslist"
            },
            {
              "name": "StarFighters",
              "description": "JavaScript and VBScript Based Empire Launcher",
              "slug": "starfighters",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#starfighters"
            },
            {
              "name": "demiguise",
              "description": "HTA encryption tool",
              "slug": "demiguise",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#demiguise"
            },
            {
              "name": "PowerZure",
              "description": "PowerShell framework to assess Azure security",
              "slug": "powerzure",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#powerzure"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Persistence",
          "declared": "4 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Impacket",
              "description": "Python script suite",
              "slug": "impacket",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#impacket"
            },
            {
              "name": "Empire",
              "description": "Post-exploitation framework",
              "slug": "empire",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#empire"
            },
            {
              "name": "SharPersist",
              "description": "Windows persistence toolkit",
              "slug": "sharpersist",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sharpersist"
            },
            {
              "name": "ligolo-ng",
              "description": "Tunneling tool that uses a TUN interface",
              "slug": "ligolo-ng",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#ligolo-ng"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Privilege Escalation",
          "declared": "11 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Crassus",
              "description": "Windows privilege escalation discovery tool",
              "slug": "crassus",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#crassus"
            },
            {
              "name": "LinPEAS",
              "description": "Linux privilege escalation",
              "slug": "linpeas",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#linpeas"
            },
            {
              "name": "WinPEAS",
              "description": "Windows privilege escalation",
              "slug": "winpeas",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#winpeas"
            },
            {
              "name": "linux-smart-enumeration",
              "description": "Linux privilege escalation",
              "slug": "linux-smart-enumeration",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#linux-smart-enumeration"
            },
            {
              "name": "Certify",
              "description": "Active directory privilege escalation",
              "slug": "certify",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#certify"
            },
            {
              "name": "Get-GPPPassword",
              "description": "Windows password extraction",
              "slug": "get-gpppassword",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#get-gpppassword"
            },
            {
              "name": "Sherlock",
              "description": "PowerShell privilege escalation tool",
              "slug": "sherlock",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sherlock"
            },
            {
              "name": "Watson",
              "description": "Windows privilege escalation tool",
              "slug": "watson",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#watson"
            },
            {
              "name": "ImpulsiveDLLHijack",
              "description": "DLL Hijack tool",
              "slug": "impulsivedllhijack",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#impulsivedllhijack"
            },
            {
              "name": "ADFSDump",
              "description": "AD FS dump tool",
              "slug": "adfsdump",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#adfsdump"
            },
            {
              "name": "BeRoot",
              "description": "Multi OS Privilege Escalation Project",
              "slug": "beroot",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#beroot"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Defense Evasion",
          "declared": "8 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Invoke-Obfuscation",
              "description": "Script obfuscator",
              "slug": "invoke-obfuscation",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#invoke-obfuscation"
            },
            {
              "name": "Veil",
              "description": "Metasploit payload obfuscator",
              "slug": "veil",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#veil"
            },
            {
              "name": "SharpBlock",
              "description": "EDR bypass via entry point execution prevention",
              "slug": "sharpblock",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sharpblock"
            },
            {
              "name": "Alcatraz",
              "description": "GUI x64 binary obfuscator",
              "slug": "alcatraz",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#alcatraz"
            },
            {
              "name": "Mangle",
              "description": "Compiled executable manipulation",
              "slug": "mangle",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#mangle"
            },
            {
              "name": "AMSI Fail",
              "description": "PowerShell snippets that break or disable AMSI",
              "slug": "amsi-fail",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#amsi-fail"
            },
            {
              "name": "ScareCrow",
              "description": "Payload creation framework designed around EDR bypass",
              "slug": "scarecrow",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#scarecrow"
            },
            {
              "name": "moonwalk",
              "description": "Linux system log and filesystem timestamp remover",
              "slug": "moonwalk",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#moonwalk"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Credential Access",
          "declared": "11 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Mimikatz",
              "description": "Windows credential extractor",
              "slug": "mimikatz",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#mimikatz"
            },
            {
              "name": "LaZagne",
              "description": "Local password extractor",
              "slug": "lazagne",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#lazagne"
            },
            {
              "name": "hashcat",
              "description": "Password hash cracking",
              "slug": "hashcat",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#hashcat"
            },
            {
              "name": "John the Ripper",
              "description": "Password hash cracking",
              "slug": "john-the-ripper",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#john-the-ripper"
            },
            {
              "name": "SCOMDecrypt",
              "description": "SCOM Credential Decryption Tool",
              "slug": "scomdecrypt",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#scomdecrypt"
            },
            {
              "name": "nanodump",
              "description": "LSASS process minidump creation",
              "slug": "nanodump",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#nanodump"
            },
            {
              "name": "eviltree",
              "description": "Tree remake for credential discovery",
              "slug": "eviltree",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#eviltree"
            },
            {
              "name": "SeeYouCM-Thief",
              "description": "Cisco phone systems configuration file parsing",
              "slug": "seeyoucm-thief",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#seeyoucm-thief"
            },
            {
              "name": "MailSniper",
              "description": "Microsoft Exchange Mail Searcher",
              "slug": "mailsniper",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#mailsniper"
            },
            {
              "name": "SharpChromium",
              "description": "Cookie, history and saved login chromium extractor",
              "slug": "sharpchromium",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#sharpchromium"
            },
            {
              "name": "dploot",
              "description": "DPAPI looting remotely in Python",
              "slug": "dploot",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#dploot"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Discovery",
          "declared": "6 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "PCredz",
              "description": "Credential discovery PCAP/live interface",
              "slug": "pcredz",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#pcredz"
            },
            {
              "name": "PingCastle",
              "description": "Active directory assessor",
              "slug": "pingcastle",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#pingcastle"
            },
            {
              "name": "Seatbelt",
              "description": "Local vulnerability scanner",
              "slug": "seatbelt",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#seatbelt"
            },
            {
              "name": "ADRecon",
              "description": "Active directory recon",
              "slug": "adrecon",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#adrecon"
            },
            {
              "name": "adidnsdump",
              "description": "Active Directory Integrated DNS dumping",
              "slug": "adidnsdump",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#adidnsdump"
            },
            {
              "name": "scavenger",
              "description": "Scanning tool for scavenging systems",
              "slug": "scavenger",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#scavenger"
            }
          ],
          "policy": "authorized_reference_only"
        },
        {
          "category": "Lateral Movement",
          "declared": "12 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "crackmapexec",
              "description": "Windows/Active directory lateral movement toolkit",
              "slug": "crackmapexec",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#crackmapexec"
            },
            {
              "name": "WMIOps",
              "description": "WMI remote commands",
              "slug": "wmiops",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#wmiops"
            },
            {
              "name": "PowerLessShell",
              "description": "Remote PowerShell without PowerShell",
              "slug": "powerlessshell",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#powerlessshell"
            },
            {
              "name": "PsExec",
              "description": "Light-weight telnet-replacement",
              "slug": "psexec",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#psexec"
            },
            {
              "name": "LiquidSnake",
              "description": "Fileless lateral movement",
              "slug": "liquidsnake",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#liquidsnake"
            },
            {
              "name": "Enabling RDP",
              "description": "Windows RDP enable command",
              "slug": "enabling-rdp",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#enabling-rdp"
            },
            {
              "name": "Upgrading shell to meterpreter",
              "description": "Reverse shell improvement",
              "slug": "upgrading-shell-to-meterpreter",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#upgrading-shell-to-meterpreter"
            },
            {
              "name": "Forwarding Ports",
              "description": "Local port forward command",
              "slug": "forwarding-ports",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#forwarding-ports"
            },
            {
              "name": "Jenkins reverse shell",
              "description": "Jenkins shell command",
              "slug": "jenkins-reverse-shell",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#jenkins-reverse-shell"
            },
            {
              "name": "ADFSpoof",
              "description": "Forge AD FS security tokens",
              "slug": "adfspoof",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#adfspoof"
            },
            {
              "name": "kerbrute",
              "description": "A tool to perform Kerberos pre-auth bruteforcing",
              "slug": "kerbrute",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#kerbrute"
            },
            {
              "name": "Coercer",
              "description": "Coerce a Windows server to authenticate",
              "slug": "coercer",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#coercer"
            },
            {
              "name": "WMIOps",
              "description": "WMI remote commands",
              "slug": "wmiops",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#wmiops"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Collection",
          "declared": "3 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "BloodHound",
              "description": "Active directory visualisation",
              "slug": "bloodhound",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#bloodhound"
            },
            {
              "name": "Snaffler",
              "description": "Active directory credential collector",
              "slug": "snaffler",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#snaffler"
            },
            {
              "name": "linWinPwn",
              "description": "Active Directory Enumeration and Vulnerability checks",
              "slug": "linwinpwn",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#linwinpwn"
            }
          ],
          "policy": "reference_only"
        },
        {
          "category": "Command and Control",
          "declared": "9 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Living Off Trusted Sites Project",
              "description": "Leverage legitimate domains for your C2",
              "slug": "living-off-trusted-sites-project",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#living-off-trusted-sites-project"
            },
            {
              "name": "Havoc",
              "description": "Command and control framework",
              "slug": "havoc",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#havoc"
            },
            {
              "name": "Covenant",
              "description": "Command and control framework (.NET)",
              "slug": "covenant",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#covenant"
            },
            {
              "name": "Merlin",
              "description": "Command and control framework (Golang)",
              "slug": "merlin",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#merlin"
            },
            {
              "name": "Metasploit Framework",
              "description": "Command and control framework (Ruby)",
              "slug": "metasploit-framework",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#metasploit-framework"
            },
            {
              "name": "Pupy",
              "description": "Command and control framework (Python)",
              "slug": "pupy",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#pupy"
            },
            {
              "name": "Brute Ratel",
              "description": "Command and control framework ($$$)",
              "slug": "brute-ratel",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#brute-ratel"
            },
            {
              "name": "NimPlant",
              "description": "C2 implant written in Nim",
              "slug": "nimplant",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#nimplant"
            },
            {
              "name": "Hoaxshell",
              "description": "PowerShell reverse shell",
              "slug": "hoaxshell",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#hoaxshell"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Exfiltration",
          "declared": "6 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Dnscat2",
              "description": "C2 via DNS tunneling",
              "slug": "dnscat2",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#dnscat2"
            },
            {
              "name": "Cloakify",
              "description": "Data transformation for exfiltration",
              "slug": "cloakify",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#cloakify"
            },
            {
              "name": "PyExfil",
              "description": "Data exfiltration PoC",
              "slug": "pyexfil",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#pyexfil"
            },
            {
              "name": "Powershell RAT",
              "description": "Python based backdoor",
              "slug": "powershell-rat",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#powershell-rat"
            },
            {
              "name": "GD-Thief",
              "description": "Google drive exfiltration",
              "slug": "gd-thief",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#gd-thief"
            }
          ],
          "policy": "blocked"
        },
        {
          "category": "Impact",
          "declared": "4 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Conti Pentester Guide Leak",
              "description": "Conti ransomware group affilate toolkit",
              "slug": "conti-pentester-guide-leak",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#conti-pentester-guide-leak"
            },
            {
              "name": "SlowLoris",
              "description": "Simple denial of service",
              "slug": "slowloris",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#slowloris"
            },
            {
              "name": "usbkill",
              "description": "Anti-forensic kill-switch",
              "slug": "usbkill",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#usbkill"
            },
            {
              "name": "Keytap",
              "description": "Get pressed keyboard keys from typing audio",
              "slug": "keytap",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/RedTeam-Tools#keytap"
            }
          ],
          "policy": "blocked"
        }
      ]
    },
    {
      "id": "blue-team",
      "source": "A-poc/BlueTeam-Tools",
      "categories": [
        {
          "category": "Blue Team Tips",
          "declared": "5 tips",
          "entry_type": "tips",
          "tools": [
            {
              "name": "Payload extraction with Process Hacker",
              "description": "@embee_research",
              "slug": "payload-extraction-with-process-hacker",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#payload-extraction-with-process-hacker"
            },
            {
              "name": "Prevent Script Execution via Double Click",
              "description": "Default Application GPO Change",
              "slug": "prevent-script-execution-via-double-click",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#prevent-script-execution-via-double-click"
            },
            {
              "name": "Detect Cryptojacking Malware with Proxy Logs",
              "description": "Dave Mckay",
              "slug": "detect-cryptojacking-malware-with-proxy-logs",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#detect-cryptojacking-malware-with-proxy-logs"
            },
            {
              "name": "Remove null bytes in CyberChef malware analysis",
              "description": "@Securityinbits",
              "slug": "remove-null-bytes-in-cyberchef-malware-analysis",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#remove-null-bytes-in-cyberchef-malware-analysis"
            },
            {
              "name": "Recover scrubbed metadata from a PDF",
              "description": "@flakpaket",
              "slug": "recover-scrubbed-metadata-from-a-pdf",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#recover-scrubbed-metadata-from-a-pdf"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Threat Hunting",
          "declared": "3 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "threathunt.app",
              "description": "Threat hunting toolkit",
              "slug": "threathuntapp",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#threathuntapp"
            },
            {
              "name": "hunt.io",
              "description": "Discover active C2 servers and perform proactive infrastructure hunting",
              "slug": "huntio",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#huntio"
            },
            {
              "name": "Validin",
              "description": "Pivot through DNS, certificates, and host responses",
              "slug": "validin",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#validin"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Network Discovery and Mapping",
          "declared": "6 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Nmap",
              "description": "Network scanner",
              "slug": "nmap",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#nmap"
            },
            {
              "name": "Nuclei",
              "description": "Vulnerability scanner",
              "slug": "nuclei",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#nuclei"
            },
            {
              "name": "Masscan",
              "description": "Fast network scanner",
              "slug": "masscan",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#masscan"
            },
            {
              "name": "Angry IP Scanner",
              "description": "IP/port scanner",
              "slug": "angry-ip-scanner",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#angry-ip-scanner"
            },
            {
              "name": "ZMap",
              "description": "Large network scanner",
              "slug": "zmap",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#zmap"
            },
            {
              "name": "Shodan",
              "description": "Internet facing asset search engine",
              "slug": "shodan",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#shodan"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Vulnerability Management",
          "declared": "5 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "OpenVAS",
              "description": "Open-source vulnerability scanner",
              "slug": "openvas",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#openvas"
            },
            {
              "name": "Nessus Essentials",
              "description": "Vulnerability scanner",
              "slug": "nessus-essentials",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#nessus-essentials"
            },
            {
              "name": "Nexpose",
              "description": "Vulnerability management tool",
              "slug": "nexpose",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#nexpose"
            },
            {
              "name": "HackerOne",
              "description": "Bug Bounty Management Platform",
              "slug": "hackerone",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#hackerone"
            },
            {
              "name": "Lynis",
              "description": "Security auditing tool for Linux, macOS, and UNIX",
              "slug": "lynis",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#lynis"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Security Monitoring",
          "declared": "11 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Sysmon",
              "description": "System Monitor for Windows",
              "slug": "sysmon",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#sysmon"
            },
            {
              "name": "Kibana",
              "description": "Data visualization and exploration",
              "slug": "kibana",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#kibana"
            },
            {
              "name": "Logstash",
              "description": "Data collection and processing",
              "slug": "logstash",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#logstash"
            },
            {
              "name": "parsedmarc",
              "description": "Email DMARC data visualisation",
              "slug": "parsedmarc",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#parsedmarc"
            },
            {
              "name": "Phishing Catcher",
              "description": "Phishing catcher using Certstream",
              "slug": "phishing-catcher",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#phishing-catcher"
            },
            {
              "name": "maltrail",
              "description": "Malicious traffic detection system",
              "slug": "maltrail",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#maltrail"
            },
            {
              "name": "AutorunsToWinEventLog",
              "description": "Windows AutoRuns Event Parser",
              "slug": "autorunstowineventlog",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#autorunstowineventlog"
            },
            {
              "name": "procfilter",
              "description": "YARA-integrated process denial framework",
              "slug": "procfilter",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#procfilter"
            },
            {
              "name": "velociraptor",
              "description": "Endpoint visibility and collection tool",
              "slug": "velociraptor",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#velociraptor"
            },
            {
              "name": "SysmonSearch",
              "description": "Sysmon event log visualisation",
              "slug": "sysmonsearch",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#sysmonsearch"
            },
            {
              "name": "Canary Tokens",
              "description": "Deception honeypot documents",
              "slug": "canary-tokens",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#canary-tokens"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Threat Tools and Techniques",
          "declared": "12 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "lolbas-project.github.io",
              "description": "Living Off The Land Windows Binaries",
              "slug": "lolbas-projectgithubio",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#lolbas-projectgithubio"
            },
            {
              "name": "gtfobins.github.io",
              "description": "Living Off The Land Linux Binaries",
              "slug": "gtfobinsgithubio",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#gtfobinsgithubio"
            },
            {
              "name": "filesec.io",
              "description": "Attacker file extensions",
              "slug": "filesecio",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#filesecio"
            },
            {
              "name": "KQL Search",
              "description": "KQL query aggregator",
              "slug": "kql-search",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#kql-search"
            },
            {
              "name": "Unprotect Project",
              "description": "Malware evasion techniques knowledge base",
              "slug": "unprotect-project",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#unprotect-project"
            },
            {
              "name": "chainsaw",
              "description": "Fast Windows Forensic Artefacts Searcher",
              "slug": "chainsaw",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#chainsaw"
            },
            {
              "name": "freq",
              "description": "Domain generation algorithm malware detection",
              "slug": "freq",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#freq"
            },
            {
              "name": "yarGen",
              "description": "YARA rule generator",
              "slug": "yargen",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#yargen"
            },
            {
              "name": "EmailAnalyzer",
              "description": "Suspicious emails analyser",
              "slug": "emailanalyzer",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#emailanalyzer"
            },
            {
              "name": "VCG",
              "description": "Code security scanning tool",
              "slug": "vcg",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#vcg"
            },
            {
              "name": "CyberChef",
              "description": "GCHQ online data manipulation platform",
              "slug": "cyberchef",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#cyberchef"
            },
            {
              "name": "PersistenceSniper",
              "description": "Find implants on Windows machines",
              "slug": "persistencesniper",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#persistencesniper"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Threat Intelligence",
          "declared": "4 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Maltego",
              "description": "Threat Intelligence Platform",
              "slug": "maltego",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#maltego"
            },
            {
              "name": "MISP",
              "description": "Malware Information Sharing Platform",
              "slug": "misp",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#misp"
            },
            {
              "name": "ThreatConnect",
              "description": "Threat data aggregation",
              "slug": "threatconnect",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#threatconnect"
            },
            {
              "name": "Adversary Emulation Library",
              "description": "An open library of adversary emulation plans",
              "slug": "adversary-emulation-library",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#adversary-emulation-library"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Incident Response Planning",
          "declared": "5 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "NIST",
              "description": "Cybersecurity Framework",
              "slug": "nist",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#nist"
            },
            {
              "name": "Incident Response Plan",
              "description": "Framework for incident response",
              "slug": "incident-response-plan",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#incident-response-plan"
            },
            {
              "name": "Ransomware Response Plan",
              "description": "Framework for ransomware response",
              "slug": "ransomware-response-plan",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#ransomware-response-plan"
            },
            {
              "name": "Incident Response Reference Guide",
              "description": "Incident preparation guidance paper",
              "slug": "incident-response-reference-guide",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#incident-response-reference-guide"
            },
            {
              "name": "Awesome Incident Response",
              "description": "List of tools for incident response",
              "slug": "awesome-incident-response",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#awesome-incident-response"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Malware Detection and Analysis",
          "declared": "11 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "VirusTotal",
              "description": "Malicious IOC Sharing Platform",
              "slug": "virustotal",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#virustotal"
            },
            {
              "name": "IDA",
              "description": "Malware disassembler and debugger",
              "slug": "ida",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#ida"
            },
            {
              "name": "Ghidra",
              "description": "Malware reverse engineering tool",
              "slug": "ghidra",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#ghidra"
            },
            {
              "name": "decode-vbe",
              "description": "Encoded VBE script decoder",
              "slug": "decode-vbe",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#decode-vbe"
            },
            {
              "name": "pafish",
              "description": "Virtual machine sandbox detector",
              "slug": "pafish",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#pafish"
            },
            {
              "name": "lookyloo",
              "description": "Phishing domain mapping",
              "slug": "lookyloo",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#lookyloo"
            },
            {
              "name": "YARA",
              "description": "Malware identification via pattern matching",
              "slug": "yara",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#yara"
            },
            {
              "name": "Cuckoo Sandbox",
              "description": "Malware analysis sandbox",
              "slug": "cuckoo-sandbox",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#cuckoo-sandbox"
            },
            {
              "name": "Radare2",
              "description": "Reverse engineering framework",
              "slug": "radare2",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#radare2"
            },
            {
              "name": "dnSpy",
              "description": ".NET debugger and assembly editor",
              "slug": "dnspy",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#dnspy"
            },
            {
              "name": "malware-traffic-analysis.net",
              "description": "Malware and packet capture samples",
              "slug": "malware-traffic-analysisnet",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#malware-traffic-analysisnet"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Data Recovery",
          "declared": "3 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Recuva",
              "description": "File recovery",
              "slug": "recuva",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#recuva"
            },
            {
              "name": "Extundelete",
              "description": "Ext3 or ext4 partition recovery",
              "slug": "extundelete",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#extundelete"
            },
            {
              "name": "TestDisk",
              "description": "Data Recovery",
              "slug": "testdisk",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#testdisk"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Digital Forensics",
          "declared": "3 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "SANS SIFT",
              "description": "Forensic toolkit",
              "slug": "sans-sift",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#sans-sift"
            },
            {
              "name": "The Sleuth Kit",
              "description": "Disk images analysis tools",
              "slug": "the-sleuth-kit",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#the-sleuth-kit"
            },
            {
              "name": "Autopsy",
              "description": "Digital forensics platform",
              "slug": "autopsy",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#autopsy"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Security Awareness Training",
          "declared": "5 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "TryHackMe",
              "description": "Cyber security challenges platform",
              "slug": "tryhackme",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#tryhackme"
            },
            {
              "name": "HackTheBox",
              "description": "Cyber security challenges platform",
              "slug": "hackthebox",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#hackthebox"
            },
            {
              "name": "CyberDefenders",
              "description": "Blue team cyber security challenges platform",
              "slug": "cyberdefenders",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#cyberdefenders"
            },
            {
              "name": "PhishMe",
              "description": "Phishing training",
              "slug": "phishme",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#phishme"
            },
            {
              "name": "kc7cyber",
              "description": "Gamified cybersecurity training platform",
              "slug": "kc7cyber",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#kc7cyber"
            }
          ],
          "policy": "defensive_reference_only"
        },
        {
          "category": "Communication and Collaboration",
          "declared": "2 tools",
          "entry_type": "tools",
          "tools": [
            {
              "name": "Twitter",
              "description": "Cyber Security Accounts",
              "slug": "twitter",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#twitter"
            },
            {
              "name": "Facebook TheatExchange",
              "description": "Malicious indicators sharing platform",
              "slug": "facebook-theatexchange",
              "execution": "not_installed",
              "adapter": null,
              "source_url": "https://github.com/A-poc/BlueTeam-Tools#facebook-theatexchange"
            }
          ],
          "policy": "defensive_reference_only"
        }
      ]
    }
  ]
} as const;
