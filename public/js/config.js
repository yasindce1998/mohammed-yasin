// Mohammed Yasin — portfolio content. Single source of truth for the WebGL
// vortex hero, the generated /work/ pages, the résumé, and the static fallbacks.

export const SITE = {
    url: 'https://mohammedyasin.vercel.app',
    title: 'Mohammed Yasin — Security Engineer & Digital Architect',
    description: 'Mohammed Yasin — security engineer building kernel-level offense and cloud-native defense. eBPF, Rust, Golang, Kubernetes. Interactive WebGL portfolio.',
    locale: 'en_US'
};

export const OWNER = {
    name: 'Mohammed Yasin',
    role: 'Security Engineer & Digital Architect',
    tagline: 'Kernel-level offense. Cloud-native defense.',
    location: 'Bengaluru, India',
    timezone: 'Asia/Kolkata',
    coords: '12.9716° N // 77.5946° E',
    email: 'yasindce1998@gmail.com',
    github: 'https://github.com/yasindce1998',
    linkedin: 'https://linkedin.com/in/mohammed-yasin-4660b9206',
    twitter: 'https://x.com/yasindce1998',
    leetcode: 'https://leetcode.com/u/yasindce1998'
};

// Shared About/resume copy so the modal and the static pages cannot drift.
export const ABOUT = {
    summary: 'I work at the boundary between creation and destruction — kernel-level offense as a rehearsal for defense, and cloud-native defense built from knowing exactly how systems fail. Five years engineering production systems across Golang, Rust, Kubernetes, and eBPF: 11 systems shipped, from kernel observability to enterprise cloud platforms.',
    stats: [
        { value: '5+', label: 'YEARS IN PRODUCTION' },
        { value: '11', label: 'SYSTEMS SHIPPED' },
        { value: 'RING 0 → CLOUD', label: 'RANGE' }
    ]
};

export const SKILLS = [
    'eBPF', 'Linux Kernel', 'Kubernetes', 'Offensive Security',
    'Golang', 'Rust', 'WebAssembly', 'Distributed Systems',
    'Runtime Security', 'Cloud Native', 'AI Agent Security', 'UEFI'
];

export const PROJECTS = [
    {
        id: 'redhands',
        num: '01',
        title: 'RedHands',
        tagline: 'Offensive Security Tooling for AI Agents',
        category: 'OFFENSE',
        focus: 'AI Agent Offense',
        year: '2026',
        status: 'ACTIVE DEVELOPMENT',
        url: 'https://github.com/yasindce1998/RedHands',
        subtitle: 'MCP server exposing offensive-security tooling to AI agents.',
        description: 'An MCP (Model Context Protocol) server that exposes 294 offensive-security tools to AI agents. Agents can chain reconnaissance, exploitation, and post-exploitation tools through a standardized interface — turning an LLM into an operator with a real toolkit, with audit logging and rate limiting built in.',
        tags: ['Golang', 'MCP', 'AI Agents', 'Offensive Tooling'],
        accent: '#ff2a4d',
        color: '#D81F3F',
        ink: '#FFF3F4',
        layout: 'band',
        headline: 'A real toolkit / for AI agents.',
        stats: [{ value: '294', label: 'offensive-security tools across 36 toolsets' }, { value: 'MCP', label: 'one standard interface for every tool' }],
        logs: ['> agent.connect(mcp://redhands)', '> tools.enumerate ... 287 loaded', '> payload.chain(recon, exploit)']
    },
    {
        id: 'aegis-shadow',
        num: '02',
        title: 'Aegis-Shadow',
        tagline: 'Dual-Module eBPF Rootkit & Runtime Auditor',
        category: 'RESEARCH',
        focus: 'Kernel Research',
        year: '2026',
        status: 'RESEARCH',
        url: 'https://github.com/yasindce1998/Aegis-Shadow',
        subtitle: 'An eBPF rootkit (Shadow) paired with a runtime detection engine (Aegis).',
        description: 'A dual-module eBPF framework. Shadow is the offense side: a rootkit with 47+ features, from process hiding and XDP-based C2 to eBPF program cloaking. Aegis is the defense side: a runtime detection engine with anomaly scoring and auto-detach of malicious BPF programs. Built for isolated-VM research into ring-0 offense and how to catch it.',
        tags: ['Rust', 'eBPF', 'Linux Kernel', 'Runtime Auditing'],
        accent: '#9d4edd',
        color: '#7B3FC4',
        ink: '#F6EEFF',
        layout: 'full',
        headline: 'Hide it. / Then catch it.',
        stats: [{ value: '2', label: 'paired modules: rootkit and auditor' }, { value: '47+', label: 'rootkit features in the Shadow offense module' }],
        logs: ['> bpf.load(aegis_shadow.o)', '> ring0.attach(tracepoint)', '> aegis.detect(hidden_process) ALERT']
    },
    {
        id: 'kubedagger',
        num: '03',
        title: 'KubeDagger',
        tagline: 'eBPF Offensive Toolkit for Kubernetes',
        category: 'OFFENSE',
        focus: 'Container Offense',
        year: '2021',
        status: 'STABLE',
        url: 'https://github.com/yasindce1998/KubeDagger',
        subtitle: 'Network discovery, process hiding, and container breakouts from inside the cluster.',
        description: 'An eBPF offensive toolkit built for Kubernetes and containerized environments: network discovery, file system monitoring, process hiding, and container breakouts, backed by a cross-platform C2 with mTLS. It demonstrates 110+ techniques for red teams validating container hardening, with purple-team detection-rule generation for blue teams.',
        tags: ['Golang', 'eBPF', 'Kubernetes', 'Container Escape'],
        accent: '#ff7a1a',
        color: '#E8650F',
        ink: '#1A0B03',
        layout: 'side',
        headline: 'Escape the pod, / from the kernel.',
        stats: [{ value: '110+', label: 'offensive techniques demonstrated' }, { value: 'eBPF', label: 'kernel-level probes, Linux 5.4+ with BTF' }],
        logs: ['> net.discover(pod_cidr)', '> hide.from(runtime_agent)', '> breakout.namespace escape']
    },
    {
        id: 'neurontrace',
        num: '04',
        title: 'NeuronTrace',
        tagline: 'Kernel-Level Behavioral Containment for AI Agents',
        category: 'DEFENSE',
        focus: 'AI Agent Defense',
        year: '2026',
        status: 'ACTIVE DEVELOPMENT',
        url: 'https://github.com/yasindce1998/NeuronTrace',
        subtitle: 'Containing AI agent behavior at the syscall layer, before damage lands.',
        description: 'Kernel-level behavioral containment for AI agents. NeuronTrace enforces default-deny policies on agent processes through BPF-LSM hooks on exec, file open, unlink, rename, connect, ptrace and task_kill — no policy rule means blocked, so a prompt-injected or runaway agent hits a hard kernel boundary, not a hopeful sandbox. Starter policies ship for Claude Code, Codex and generic agents.',
        tags: ['Rust', 'eBPF', 'LSM', 'AI Containment'],
        accent: '#00f2fe',
        color: '#12B8C4',
        ink: '#021417',
        layout: 'band',
        headline: 'Fence the agent / at the syscall.',
        stats: [{ value: '7', label: 'event types intercepted via BPF-LSM hooks' }, { value: 'LSM', label: 'hooks enforce the boundary, not a sandbox' }],
        logs: ['> profile.agent(policy.yaml)', '> fence.syscalls(openat, execve)', '> contain.breach_attempt BLOCKED']
    },
    {
        id: 'barzakh',
        num: '05',
        title: 'Barzakh',
        tagline: 'Firmware Threat Research Platform',
        category: 'RESEARCH',
        focus: 'Firmware Research',
        year: '2026',
        status: 'RESEARCH',
        url: 'https://github.com/yasindce1998/Barzakh',
        subtitle: 'Modeling bootkit threats from BlackLotus to CosmicStrand — with paired detection.',
        description: 'A firmware research platform modeling real-world bootkit threats — BlackLotus, LogoFAIL, CosmicStrand — as reproducible lab artifacts, each paired with a working detection. Barzakh (the boundary between worlds) studies the gap between firmware and OS: UEFI implants, boot-chain persistence, and the trust boundaries that fail before the kernel ever loads.',
        tags: ['Rust', 'C', 'UEFI', 'Bootkit Analysis'],
        accent: '#ffb700',
        color: '#E5A400',
        ink: '#1A1200',
        layout: 'full',
        headline: 'Trust fails / before boot.',
        stats: [{ value: '138', label: 'specialized firmware detectors in the scanner' }, { value: '21', label: 'EDK II offense modules across 3 architectures' }],
        logs: ['> boot.chain(uefi → shim → grub)', '> implant.model(blacklotus)', '> detect.early_boot OK']
    },
    {
        id: 'warmor',
        num: '06',
        title: 'Warmor',
        tagline: 'eBPF Monitoring with WebAssembly Policies',
        category: 'DEFENSE',
        focus: 'Runtime Defense',
        year: '2025',
        status: 'ACTIVE DEVELOPMENT',
        url: 'https://github.com/yasindce1998/Warmor',
        subtitle: 'Syscall visibility from eBPF, policy logic from WebAssembly.',
        description: 'Warmor fuses two runtimes: eBPF and LSM hooks for syscall monitoring in the kernel, and WebAssembly for expressing security policies as portable, sandboxed modules. Write a policy once in YAML or Rust, compile it to WASM — the kernel feeds events, WASM decides, and enforcement happens at the source. Linux is mature; Windows and macOS are experimental.',
        tags: ['Golang', 'eBPF', 'WebAssembly', 'Policy Engine'],
        accent: '#00ff9d',
        color: '#14C97E',
        ink: '#03140B',
        layout: 'side',
        headline: 'eBPF sees. / WASM decides.',
        stats: [{ value: '7', label: 'LSM-BPF hooks, plus 3 tracepoints' }, { value: 'WASM', label: 'portable, sandboxed policy modules' }],
        logs: ['> monitor.attach(syscall_trace)', '> policy.load(wasm) verified', '> verdict.deny(execve /tmp/x)']
    },
    {
        id: 'staticzero',
        num: '07',
        title: 'StaticZero',
        tagline: 'eBPF Telecom Security Framework',
        category: 'RESEARCH',
        focus: 'Telecom Research',
        year: '2026',
        status: 'RESEARCH',
        url: 'https://github.com/yasindce1998/StaticZero',
        subtitle: 'Rogue towers, downgrade attacks, and IMSI catchers — from 2G to the 6G horizon.',
        description: 'An eBPF framework for telecom security research, from 2G/SS7 to 5G-Advanced and the 6G horizon, plus satellite, Wi-Fi, Bluetooth and IoT radios. Kernel probes on the modem, QMI, GTP and SCTP paths feed detection modules for rogue towers, protocol downgrades and IMSI catching, and a cross-layer correlation engine. A research catalog: only some modules are validated end-to-end.',
        tags: ['Rust', 'eBPF', '5G', 'Rogue Tower Detection'],
        accent: '#3a86ff',
        color: '#2F6FE0',
        ink: '#F0F6FF',
        layout: 'band',
        headline: 'Is that tower / really yours?',
        stats: [{ value: '112', label: 'offense features, from 2G to the 6G horizon' }, { value: '55', label: 'defense modules plus a correlation engine' }],
        logs: ['> radio.monitor(2G..6G)', '> downgrade.attack DETECTED', '> tower.trust(fingerprint) LOW']
    },
    {
        id: 'blocktack',
        num: '08',
        title: 'BlockTack',
        tagline: 'Adversary Simulation for Blockchain Systems',
        category: 'OFFENSE',
        focus: 'Blockchain Offense',
        year: '2026',
        status: 'STABLE',
        url: 'https://github.com/yasindce1998/BlockTack',
        subtitle: 'Recon to verified profit across contracts, nodes, p2p, oracles and economics.',
        description: 'An adversary-simulation platform for whole blockchain systems: contracts, nodes, p2p networks, oracles, off-chain infrastructure and the economics that hold them together. The platform proves itself against real exploits: historical incidents such as Euler 2023 are replayed on mainnet forks, with the attacker\'s profit verified against the on-chain record (exact to the wei for Curve/Vyper). Simulations run in memory and nothing is broadcast.',
        tags: ['Solidity', 'Go', 'Rust', 'revm', 'Blockchain Security'],
        accent: '#22d3ee',
        color: '#0E8FA3',
        ink: '#F0FDFF',
        layout: 'band',
        headline: 'Recon. Exploit. / Prove. Report.',
        stats: [{ value: '14', label: 'exploits reproduced on forks' }, { value: '53', label: 'weakness classes across six layers' }],
        logs: ['> campaign.run(naive-oracle-vault)', '> exploit.simulate(no broadcast)', '> profit.verified 14.99 ETH']
    },
    {
        id: 'redagent',
        num: '09',
        title: 'RedAgent',
        tagline: 'Autonomous Offensive-Security Agent',
        category: 'OFFENSE',
        focus: 'AI Agent Offense',
        year: '2026',
        status: 'ACTIVE DEVELOPMENT',
        url: 'https://github.com/yasindce1998/RedAgent',
        subtitle: 'Goal in, evidence out: an agent over MCP with scope guardrails and a hash-chained audit ledger.',
        description: 'An autonomous offensive-security agent written in Rust. It takes a goal, plans the next step, and runs each action as a structured MCP call through RedHands, under scope rules and approval gates. Every intent, guard decision and tool result goes into a hash-chained ledger, so a finished engagement can be verified, retested and exported as SARIF, CycloneDX or ATT&CK layers.',
        tags: ['Rust', 'MCP', 'AI Agents', 'Audit Ledger'],
        accent: '#9b5cff',
        color: '#6B3BD6',
        ink: '#F6F0FF',
        layout: 'full',
        headline: 'Goal in. / Evidence out.',
        stats: [{ value: '294', label: 'RedHands tools behind approval gates' }, { value: 'SHA-256', label: 'hash-chained ledger for every action' }],
        logs: ['> agent.plan(goal: verify lab)', '> guard.check(scope) ALLOW', '> ledger.append(hash) VERIFIED']
    }
];

// Experience timeline (About modal)
export const EXPERIENCE = [
    { role: 'Application Developer', company: 'IBM', period: '2025 — PRESENT' },
    { role: 'Software Engineer (A2)', company: 'EPAM Systems', period: '2025' },
    { role: 'Senior Software Developer', company: 'Infosys', period: '2023 — 2025' },
    { role: 'Cyber Security Engineer', company: 'AccuKnox', period: '2021 — 2023' }
];

export const CLIENT_WORK = [
    { client: 'Kroger', via: 'IBM', note: 'Geospatial location services & delivery routing — Golang, PostGIS, YugabyteDB, Redis' },
    { client: 'P&G', via: 'EPAM', note: 'AI-driven video analytics platform — Kafka ingestion, Golang consumers' },
    { client: 'Bank of America', via: 'Infosys', note: 'Self-service cloud provisioning with compliance guardrails — OpenShift, Tekton, ArgoCD' },
    { client: 'AccuKnox SaaS + KubeArmor', via: 'AccuKnox', note: 'Runtime security enforcement & workload hardening — BPF-LSM, AppArmor' }
];
