// ============================================================
// MITRE ATT&CK Enterprise Framework Data
// Complete Tactics + Key Techniques
// ============================================================

import { MitreTactic, MitreTechnique } from '../types/index';

export const MITRE_TACTICS: MitreTactic[] = [
  {
    id: 'TA0043',
    name: 'Reconnaissance',
    shortName: 'recon',
    description: 'Gathering information to plan future adversary operations.',
    order: 1,
  },
  {
    id: 'TA0042',
    name: 'Resource Development',
    shortName: 'resource-dev',
    description: 'Establishing resources to support operations.',
    order: 2,
  },
  {
    id: 'TA0001',
    name: 'Initial Access',
    shortName: 'initial-access',
    description: 'Trying to get into the network.',
    order: 3,
  },
  {
    id: 'TA0002',
    name: 'Execution',
    shortName: 'execution',
    description: 'Trying to run malicious code.',
    order: 4,
  },
  {
    id: 'TA0003',
    name: 'Persistence',
    shortName: 'persistence',
    description: 'Trying to maintain a foothold.',
    order: 5,
  },
  {
    id: 'TA0004',
    name: 'Privilege Escalation',
    shortName: 'priv-esc',
    description: 'Trying to gain higher-level permissions.',
    order: 6,
  },
  {
    id: 'TA0005',
    name: 'Defense Evasion',
    shortName: 'defense-evasion',
    description: 'Trying to avoid being detected.',
    order: 7,
  },
  {
    id: 'TA0006',
    name: 'Credential Access',
    shortName: 'cred-access',
    description: 'Stealing account names and passwords.',
    order: 8,
  },
  {
    id: 'TA0007',
    name: 'Discovery',
    shortName: 'discovery',
    description: 'Trying to figure out the environment.',
    order: 9,
  },
  {
    id: 'TA0008',
    name: 'Lateral Movement',
    shortName: 'lateral-movement',
    description: 'Trying to move through the environment.',
    order: 10,
  },
  {
    id: 'TA0009',
    name: 'Collection',
    shortName: 'collection',
    description: 'Gathering data of interest.',
    order: 11,
  },
  {
    id: 'TA0011',
    name: 'Command and Control',
    shortName: 'c2',
    description: 'Communicating with compromised systems.',
    order: 12,
  },
  {
    id: 'TA0010',
    name: 'Exfiltration',
    shortName: 'exfiltration',
    description: 'Stealing data from the network.',
    order: 13,
  },
  {
    id: 'TA0040',
    name: 'Impact',
    shortName: 'impact',
    description: 'Manipulate, interrupt, or destroy systems and data.',
    order: 14,
  },
];

export const MITRE_TECHNIQUES: MitreTechnique[] = [
  // Reconnaissance
  { id: 'T1595', name: 'Active Scanning', tacticIds: ['TA0043'], description: 'Actively probe victim infrastructure to gather information.', url: 'https://attack.mitre.org/techniques/T1595/' },
  { id: 'T1592', name: 'Gather Victim Host Information', tacticIds: ['TA0043'], description: 'Gather information about victim hosts.', url: 'https://attack.mitre.org/techniques/T1592/' },
  { id: 'T1589', name: 'Gather Victim Identity Information', tacticIds: ['TA0043'], description: 'Gather credentials and identity info.', url: 'https://attack.mitre.org/techniques/T1589/' },
  { id: 'T1590', name: 'Gather Victim Network Information', tacticIds: ['TA0043'], description: 'Gather network configuration details.', url: 'https://attack.mitre.org/techniques/T1590/' },
  { id: 'T1591', name: 'Gather Victim Org Information', tacticIds: ['TA0043'], description: 'Gather organizational details.', url: 'https://attack.mitre.org/techniques/T1591/' },
  { id: 'T1598', name: 'Phishing for Information', tacticIds: ['TA0043'], description: 'Send phishing messages to gather information.', url: 'https://attack.mitre.org/techniques/T1598/' },

  // Resource Development
  { id: 'T1583', name: 'Acquire Infrastructure', tacticIds: ['TA0042'], description: 'Buy/rent infrastructure for operations.', url: 'https://attack.mitre.org/techniques/T1583/' },
  { id: 'T1586', name: 'Compromise Accounts', tacticIds: ['TA0042'], description: 'Compromise accounts for use in operations.', url: 'https://attack.mitre.org/techniques/T1586/' },

  // Initial Access
  { id: 'T1190', name: 'Exploit Public-Facing Application', tacticIds: ['TA0001'], description: 'Exploit vulnerabilities in internet-facing systems.', url: 'https://attack.mitre.org/techniques/T1190/' },
  { id: 'T1566', name: 'Phishing', tacticIds: ['TA0001'], description: 'Send phishing messages to gain access.', url: 'https://attack.mitre.org/techniques/T1566/' },
  { id: 'T1078', name: 'Valid Accounts', tacticIds: ['TA0001', 'TA0003', 'TA0004', 'TA0005'], description: 'Use legitimate credentials.', url: 'https://attack.mitre.org/techniques/T1078/' },

  // Execution
  { id: 'T1059', name: 'Command and Scripting Interpreter', tacticIds: ['TA0002'], description: 'Abuse command and script interpreters.', url: 'https://attack.mitre.org/techniques/T1059/' },
  { id: 'T1053', name: 'Scheduled Task/Job', tacticIds: ['TA0002', 'TA0003', 'TA0004'], description: 'Abuse task scheduling for execution.', url: 'https://attack.mitre.org/techniques/T1053/' },

  // Persistence
  { id: 'T1136', name: 'Create Account', tacticIds: ['TA0003'], description: 'Create new accounts.', url: 'https://attack.mitre.org/techniques/T1136/' },

  // Privilege Escalation
  { id: 'T1548', name: 'Abuse Elevation Control Mechanism', tacticIds: ['TA0004', 'TA0005'], description: 'Bypass elevation controls.', url: 'https://attack.mitre.org/techniques/T1548/' },

  // Defense Evasion
  { id: 'T1070', name: 'Indicator Removal', tacticIds: ['TA0005'], description: 'Remove indicators of compromise.', url: 'https://attack.mitre.org/techniques/T1070/' },

  // Credential Access
  { id: 'T1110', name: 'Brute Force', tacticIds: ['TA0006'], description: 'Use brute force to obtain credentials.', url: 'https://attack.mitre.org/techniques/T1110/' },
  { id: 'T1003', name: 'OS Credential Dumping', tacticIds: ['TA0006'], description: 'Dump credentials from the OS.', url: 'https://attack.mitre.org/techniques/T1003/' },

  // Discovery
  { id: 'T1046', name: 'Network Service Discovery', tacticIds: ['TA0007'], description: 'Discover network services.', url: 'https://attack.mitre.org/techniques/T1046/' },
  { id: 'T1083', name: 'File and Directory Discovery', tacticIds: ['TA0007'], description: 'Enumerate files and directories.', url: 'https://attack.mitre.org/techniques/T1083/' },

  // Lateral Movement
  { id: 'T1021', name: 'Remote Services', tacticIds: ['TA0008'], description: 'Use remote services to move laterally.', url: 'https://attack.mitre.org/techniques/T1021/' },

  // Collection
  { id: 'T1005', name: 'Data from Local System', tacticIds: ['TA0009'], description: 'Collect data from local system.', url: 'https://attack.mitre.org/techniques/T1005/' },

  // Command and Control
  { id: 'T1071', name: 'Application Layer Protocol', tacticIds: ['TA0011'], description: 'Use application layer protocols for C2.', url: 'https://attack.mitre.org/techniques/T1071/' },

  // Exfiltration
  { id: 'T1041', name: 'Exfiltration Over C2 Channel', tacticIds: ['TA0010'], description: 'Exfiltrate over existing C2 channel.', url: 'https://attack.mitre.org/techniques/T1041/' },

  // Impact
  { id: 'T1486', name: 'Data Encrypted for Impact', tacticIds: ['TA0040'], description: 'Encrypt data for impact.', url: 'https://attack.mitre.org/techniques/T1486/' },
];
