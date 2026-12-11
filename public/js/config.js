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
        description: 'An MCP (Model Context Protocol) server that hands AI agents a full offensive-security workbench. Agents can chain reconnaissance, exploitation, and post-exploitation tools through a standardized interface — turning an LLM into an operator with a real toolkit, and giving defenders a platform to study how agentic offense actually behaves.',
        tags: ['Golang', 'MCP', 'AI Agents', 'Offensive Tooling'],
        accent: '#ff2a4d',
        color: '#D81F3F',
        ink: '#FFF3F4',
        layout: 'band',
        headline: 'A real toolkit / for AI agents.',
        stats: [{ value: '3', label: 'attack phases chained, recon to post-exploitation' }, { value: 'MCP', label: 'one standard interface for every tool' }],
        logs: ['> agent.connect(mcp://redhands)', '> tools.enumerate ... 23 loaded', '> payload.chain(recon, exploit)']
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
        subtitle: 'Rootkit techniques paired module-for-module with runtime auditing.',
        description: 'A dual-module eBPF framework that pairs kernel rootkit techniques with their runtime audit counterparts — every hiding primitive ships with the detection that catches it. Built to understand ring-0 offense honestly: process hiding, syscall hijacking, and tracepoint manipulation, each mirrored by a verifier-grade audit hook.',
        tags: ['Rust', 'eBPF', 'Linux Kernel', 'Runtime Auditing'],
        accent: '#9d4edd',
        color: '#7B3FC4',
        ink: '#F6EEFF',
        layout: 'full',
        headline: 'Hide it. / Then catch it.',
        stats: [{ value: '2', label: 'paired modules: rootkit and auditor' }, { value: '3', label: 'hiding primitives, each with a detector' }],
        logs: ['> bpf.load(aegis_shadow.o)', '> ring0.attach(tracepoint)', '> audit.mirror(hide_module) OK']
    },
    {
        id: 'kubedagger',
        num: '03',
        title: 'KubeDagger',
        tagline: 'eBPF Offensive Toolkit for Kubernetes',
        category: 'OFFENSE',
        focus: 'Container Offense',
        year: '2023',
        status: 'STABLE',
        url: 'https://github.com/yasindce1998/KubeDagger',
        subtitle: 'Network discovery, process hiding, and container breakouts from inside the cluster.',
        description: 'An eBPF offensive toolkit built for Kubernetes environments: in-cluster network discovery, process hiding from security agents, and container escape primitives — all running at the kernel level where most runtime defenses cannot see. Designed for red teams validating container hardening and for blue teams understanding their blind spots.',
        tags: ['Golang', 'eBPF', 'Kubernetes', 'Container Escape'],
        accent: '#ff7a1a',
        color: '#E8650F',
        ink: '#1A0B03',
        layout: 'side',
        headline: 'Escape the pod, / from the kernel.',
        stats: [{ value: '3', label: 'attack families, discovery to breakout' }, { value: 'eBPF', label: 'runs below the runtime agents' }],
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
        description: 'Kernel-level behavioral containment for AI agents operating at the syscall layer. NeuronTrace profiles what an agent is supposed to do, then fences what it can do — intercepting file, network, and process syscalls through eBPF/LSM hooks so a prompt-injected or runaway agent hits a hard kernel boundary, not a hopeful sandbox.',
        tags: ['Rust', 'eBPF', 'LSM', 'AI Containment'],
        accent: '#00f2fe',
        color: '#12B8C4',
        ink: '#021417',
        layout: 'band',
        headline: 'Fence the agent / at the syscall.',
        stats: [{ value: '3', label: 'syscall classes fenced: file, network, process' }, { value: 'LSM', label: 'hooks enforce the boundary, not a sandbox' }],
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
        stats: [{ value: '3', label: 'bootkits modeled, each with a detection' }, { value: 'UEFI', label: 'firmware-level lab artifacts' }],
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
        status: 'STABLE',
        url: 'https://github.com/yasindce1998/Warmor',
        subtitle: 'Syscall visibility from eBPF, policy logic from WebAssembly.',
        description: 'Warmor fuses two runtimes: eBPF for zero-overhead syscall monitoring in the kernel, and WebAssembly for expressing security policies as portable, sandboxed modules. Policies compile once and run anywhere — the kernel feeds events, WASM decides, and enforcement happens at the source.',
        tags: ['Golang', 'eBPF', 'WebAssembly', 'Policy Engine'],
        accent: '#00ff9d',
        color: '#14C97E',
        ink: '#03140B',
        layout: 'side',
        headline: 'eBPF sees. / WASM decides.',
        stats: [{ value: '2', label: 'runtimes fused: eBPF and WebAssembly' }, { value: 'WASM', label: 'portable, sandboxed policy modules' }],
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
        subtitle: 'Rogue towers, downgrade attacks, and IMSI catchers — from 2G through 5G.',
        description: 'An eBPF framework for telecom security research across 2G–5G: detecting rogue base stations, inter-radio downgrade attacks, and IMSI catchers from the device side. StaticZero instruments the modem interface boundary so a phone can tell when the network beneath it stops being trustworthy.',
        tags: ['Rust', 'eBPF', '5G', 'Rogue Tower Detection'],
        accent: '#3a86ff',
        color: '#2F6FE0',
        ink: '#F0F6FF',
        layout: 'band',
        headline: 'Is that tower / really yours?',
        stats: [{ value: '4', label: 'radio generations covered, 2G to 5G' }, { value: 'IMSI', label: 'catchers detected from the device side' }],
        logs: ['> radio.monitor(2G..5G)', '> downgrade.attack DETECTED', '> tower.trust(fingerprint) LOW']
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
        description: 'An adversary-simulation platform for whole blockchain systems: contracts, nodes, p2p networks, oracles, off-chain infrastructure and the economics that hold them together. Every finding is checked against real exploits: historical incidents such as Euler 2023 are replayed on mainnet forks, with the attacker\'s profit verified to the wei. Simulations run in memory and nothing is broadcast.',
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
