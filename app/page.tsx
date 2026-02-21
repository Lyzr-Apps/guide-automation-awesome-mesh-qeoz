'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  FiGrid,
  FiPlusCircle,
  FiClock,
  FiSearch,
  FiFileText,
  FiImage,
  FiDownload,
  FiEdit3,
  FiEye,
  FiArrowLeft,
  FiLoader,
  FiAlertCircle,
  FiCheckCircle,
  FiBook,
  FiUser,
  FiX,
  FiChevronRight,
  FiZap,
  FiRefreshCw,
  FiTrash2,
  FiMenu,
  FiCpu,
} from 'react-icons/fi'

// --- AGENT IDS ---
const GUIDE_ORCHESTRATOR_ID = '69995b90bdf6b4ca4c1bed4d'
const DIAGRAM_GENERATOR_ID = '69995b9d0ab3a50ca2485394'

// --- AGENT INFO ---
const AGENTS = [
  { id: GUIDE_ORCHESTRATOR_ID, name: 'Guide Orchestrator', purpose: 'Coordinates research and writing sub-agents to produce structured implementation guides', type: 'Manager' },
  { id: '69995b80bdf6b4ca4c1bed44', name: 'Research Agent', purpose: 'Researches best practices and technical details', type: 'Sub-Agent' },
  { id: '69995b80a63b170a3b816fc0', name: 'Writing Agent', purpose: 'Writes clear, structured guide content', type: 'Sub-Agent' },
  { id: DIAGRAM_GENERATOR_ID, name: 'Diagram Generator', purpose: 'Generates process flowcharts and architecture diagrams', type: 'Image' },
]

// --- TYPES ---
interface Guide {
  id: string;
  title: string;
  topic: string;
  scope: string;
  audience: string;
  specifications: string;
  instructions: string;
  overview: string;
  prerequisites: string;
  stepByStepProcedure: string;
  validation: string;
  troubleshooting: string;
  researchSources: string;
  diagrams: string[];
  diagramDescription: string;
  diagramType: string;
  diagramElements: string;
  pdfUrl: string | null;
  status: 'draft' | 'generating' | 'complete';
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  topic: string;
  scope: string;
  audience: string;
  specifications: string;
  instructions: string;
}

// --- ERROR BOUNDARY ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- MARKDOWN RENDERER ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-serif font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>;
        if (line.startsWith('## '))
          return <h3 key={i} className="font-serif font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('# '))
          return <h2 key={i} className="font-serif font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
}

// --- SAMPLE DATA ---
const SAMPLE_GUIDES: Guide[] = [
  {
    id: 'sample-1',
    title: 'Kubernetes Cluster Setup Guide',
    topic: 'Kubernetes',
    scope: 'Production-grade cluster setup on AWS EKS',
    audience: 'DevOps Engineers',
    specifications: 'Multi-AZ deployment, auto-scaling, monitoring with Prometheus',
    instructions: 'Include security hardening steps',
    overview: '## Overview\n\nThis guide covers the end-to-end process of setting up a production-grade Kubernetes cluster on AWS EKS. It includes best practices for **high availability**, **security hardening**, and **observability** through Prometheus and Grafana.\n\nThe target environment supports microservices architectures with auto-scaling capabilities across multiple availability zones.',
    prerequisites: '## Prerequisites\n\n- AWS Account with administrative access\n- AWS CLI v2 installed and configured\n- kubectl v1.28+ installed\n- Helm v3.12+ installed\n- Terraform v1.5+ (optional, for IaC approach)\n- Basic understanding of container orchestration\n- Domain name for ingress configuration',
    stepByStepProcedure: '## Step-by-Step Procedure\n\n### 1. Create the EKS Cluster\n\nUse eksctl or Terraform to provision the cluster:\n\n- Configure VPC with public and private subnets\n- Set up NAT gateways for private subnet internet access\n- Create the EKS control plane with Kubernetes 1.28\n\n### 2. Configure Node Groups\n\n- Create managed node groups with t3.large instances\n- Enable auto-scaling (min: 2, max: 10)\n- Configure spot instances for cost optimization\n\n### 3. Install Core Components\n\n- Deploy AWS Load Balancer Controller\n- Install cert-manager for TLS certificates\n- Set up ExternalDNS for Route53 integration\n\n### 4. Security Hardening\n\n- Enable Pod Security Standards\n- Configure network policies with Calico\n- Set up RBAC roles and service accounts\n- Enable audit logging\n\n### 5. Monitoring Setup\n\n- Deploy Prometheus stack via Helm\n- Configure Grafana dashboards\n- Set up alerting rules for critical metrics',
    validation: '## Validation Steps\n\n1. **Cluster Health**: Run `kubectl get nodes` to verify all nodes are Ready\n2. **Pod Scheduling**: Deploy a test nginx pod and verify it schedules correctly\n3. **Auto-scaling**: Trigger load test and verify HPA scales pods\n4. **Networking**: Verify ingress routes traffic correctly\n5. **Monitoring**: Check Prometheus targets and Grafana dashboards',
    troubleshooting: '## Troubleshooting\n\n- **Nodes not joining**: Check security group rules and IAM role permissions\n- **Pods stuck in Pending**: Verify resource requests and node capacity\n- **DNS resolution failures**: Check CoreDNS pods and ConfigMap\n- **Load balancer not provisioning**: Verify AWS LB Controller and service annotations',
    researchSources: '## Research Sources\n\n- AWS EKS Best Practices Guide (https://aws.github.io/aws-eks-best-practices/)\n- Kubernetes Official Documentation (https://kubernetes.io/docs/)\n- CNCF Cloud Native Security Whitepaper\n- Production-Ready Microservices by Susan Fowler',
    diagrams: [],
    diagramDescription: '',
    diagramType: '',
    diagramElements: '',
    pdfUrl: null,
    status: 'complete',
    createdAt: '2026-02-20T10:30:00Z',
    updatedAt: '2026-02-20T10:45:00Z',
  },
  {
    id: 'sample-2',
    title: 'CI/CD Pipeline with GitHub Actions',
    topic: 'CI/CD Pipeline',
    scope: 'Automated testing, building, and deployment pipeline',
    audience: 'Developers',
    specifications: 'GitHub Actions, Docker, AWS ECR, ArgoCD',
    instructions: 'Focus on GitOps workflow',
    overview: '## Overview\n\nThis guide walks through implementing a complete CI/CD pipeline using **GitHub Actions** for automation, **Docker** for containerization, **AWS ECR** for image storage, and **ArgoCD** for GitOps-based deployments.',
    prerequisites: '## Prerequisites\n\n- GitHub repository with application code\n- Docker installed locally\n- AWS account with ECR access\n- ArgoCD installed on target cluster\n- Basic YAML and Docker knowledge',
    stepByStepProcedure: '## Steps\n\n### 1. Configure GitHub Actions Workflow\n\n- Create `.github/workflows/ci.yml`\n- Set up build and test jobs\n- Configure secret management\n\n### 2. Build and Push Docker Images\n\n- Create multi-stage Dockerfile\n- Push to AWS ECR on merge to main\n\n### 3. Configure ArgoCD\n\n- Set up GitOps repository\n- Configure auto-sync policies',
    validation: '## Validation\n\n1. Push a commit and verify pipeline runs\n2. Check Docker image appears in ECR\n3. Verify ArgoCD syncs the deployment',
    troubleshooting: '## Troubleshooting\n\n- **Build failures**: Check Dockerfile syntax and dependencies\n- **Push rejected**: Verify ECR credentials and IAM policies\n- **ArgoCD out of sync**: Check Git repository permissions',
    researchSources: '## Sources\n\n- GitHub Actions Documentation\n- ArgoCD Official Docs\n- Docker Best Practices Guide',
    diagrams: [],
    diagramDescription: '',
    diagramType: '',
    diagramElements: '',
    pdfUrl: null,
    status: 'complete',
    createdAt: '2026-02-19T14:00:00Z',
    updatedAt: '2026-02-19T14:30:00Z',
  },
  {
    id: 'sample-3',
    title: 'PostgreSQL High Availability Setup',
    topic: 'Database HA',
    scope: 'PostgreSQL streaming replication with automatic failover',
    audience: 'System Administrators',
    specifications: 'Patroni, etcd, HAProxy, PostgreSQL 16',
    instructions: '',
    overview: '',
    prerequisites: '',
    stepByStepProcedure: '',
    validation: '',
    troubleshooting: '',
    researchSources: '',
    diagrams: [],
    diagramDescription: '',
    diagramType: '',
    diagramElements: '',
    pdfUrl: null,
    status: 'draft',
    createdAt: '2026-02-18T09:15:00Z',
    updatedAt: '2026-02-18T09:15:00Z',
  },
]

// --- HELPER FUNCTIONS ---
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'complete': return 'bg-green-100 text-green-800 border-green-300';
    case 'generating': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'draft': return 'bg-gray-100 text-gray-600 border-gray-300';
    default: return 'bg-gray-100 text-gray-600 border-gray-300';
  }
}

// --- SIDEBAR COMPONENT ---
function Sidebar({
  currentView,
  setCurrentView,
  sidebarOpen,
  setSidebarOpen,
  onNewGuide,
}: {
  currentView: string;
  setCurrentView: (v: 'dashboard' | 'creator' | 'detail') => void;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
  onNewGuide: () => void;
}) {
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: FiGrid, action: () => setCurrentView('dashboard') },
    { id: 'creator' as const, label: 'New Guide', icon: FiPlusCircle, action: onNewGuide },
  ];

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 z-40 h-full w-64 bg-card border-r border-border flex flex-col transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <FiBook className="w-5 h-5 text-foreground flex-shrink-0" />
            <h1 className="font-serif font-bold text-base tracking-tight text-foreground leading-tight">Implementation Guide Hub</h1>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id || (currentView === 'detail' && item.id === 'dashboard');
            return (
              <button
                key={item.id}
                onClick={() => {
                  item.action();
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
          <Separator className="my-3" />
          <div className="px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">History</p>
            <div className="flex items-center gap-2 text-muted-foreground px-0 py-1">
              <FiClock className="w-3.5 h-3.5" />
              <span className="text-xs">Recent guides on dashboard</span>
            </div>
          </div>
        </nav>
        <div className="p-4 border-t border-border">
          <p className="text-[10px] text-muted-foreground">Powered by Lyzr Agents</p>
        </div>
      </aside>
    </>
  );
}

// --- GUIDE SECTION RENDERER ---
function GuideSection({
  title,
  content,
  icon,
  isEditing,
  fieldKey,
  onContentChange,
}: {
  title: string;
  content: string;
  icon: React.ReactNode;
  isEditing: boolean;
  fieldKey: string;
  onContentChange: (key: string, val: string) => void;
}) {
  if (!content && !isEditing) return null;
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="font-serif font-bold text-base tracking-tight text-foreground">{title}</h3>
      </div>
      {isEditing ? (
        <Textarea
          value={content}
          onChange={(e) => onContentChange(fieldKey, e.target.value)}
          className="min-h-[150px] text-sm leading-relaxed font-sans border-border"
          rows={8}
        />
      ) : (
        <div className="text-foreground leading-relaxed tracking-tight font-sans">
          {renderMarkdown(content)}
        </div>
      )}
    </div>
  );
}

// --- IMAGE ZOOM MODAL ---
function ImageZoomModal({
  imageUrl,
  isOpen,
  onClose,
}: {
  imageUrl: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !imageUrl) return null;
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full p-2 bg-card border border-border">
        <DialogHeader>
          <DialogTitle className="font-serif text-sm">Diagram Preview</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-center p-2">
          <img src={imageUrl} alt="Diagram zoom" className="max-w-full max-h-[75vh] object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

// --- LOADING SKELETON ---
function GuideLoadingSkeleton({ phase }: { phase: string }) {
  const phaseMessages: Record<string, string> = {
    researching: 'Researching best practices and technical details...',
    writing: 'Writing structured guide content...',
    complete: 'Finalizing guide...',
    idle: 'Preparing...',
  };
  return (
    <div className="max-w-2xl mx-auto space-y-6 p-6">
      <div className="flex items-center gap-3 mb-6">
        <FiLoader className="w-5 h-5 animate-spin text-foreground" />
        <p className="font-serif font-semibold text-foreground tracking-tight">{phaseMessages[phase] || 'Generating guide...'}</p>
      </div>
      <div className="w-full bg-secondary h-2 overflow-hidden">
        <div className={`h-full bg-foreground transition-all duration-1000 ${phase === 'researching' ? 'w-1/3' : phase === 'writing' ? 'w-2/3' : 'w-full'}`} />
      </div>
      <div className="space-y-4 mt-8">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/5" />
        <div className="mt-6" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-5/6" />
        <div className="mt-6" />
        <Skeleton className="h-6 w-2/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

// --- AGENT STATUS ---
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="border border-border shadow-none">
      <CardHeader className="py-3 px-4">
        <CardTitle className="font-serif text-sm tracking-tight flex items-center gap-2">
          <FiCpu className="w-4 h-4" />
          Agent Status
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="space-y-2">
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 text-xs">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <span className={`font-medium flex-shrink-0 ${activeAgentId === agent.id ? 'text-foreground' : 'text-muted-foreground'}`}>{agent.name}</span>
              <span className="text-muted-foreground/60 truncate hidden sm:inline">{agent.type}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// --- MAIN PAGE ---
export default function Page() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'creator' | 'detail'>('dashboard');
  const [guides, setGuides] = useState<Guide[]>([]);
  const [currentGuide, setCurrentGuide] = useState<Guide | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationPhase, setGenerationPhase] = useState<'idle' | 'researching' | 'writing' | 'complete'>('idle');
  const [isDiagramGenerating, setIsDiagramGenerating] = useState(false);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sampleDataOn, setSampleDataOn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [zoomImage, setZoomImage] = useState<string>('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [creatorPhase, setCreatorPhase] = useState<'form' | 'result'>('form');
  const [activeTab, setActiveTab] = useState('overview');

  const [formData, setFormData] = useState<FormData>({
    topic: '',
    scope: '',
    audience: 'Developers',
    specifications: '',
    instructions: '',
  });

  // --- LOAD FROM LOCALSTORAGE ---
  useEffect(() => {
    try {
      const saved = localStorage.getItem('implementation-guides');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setGuides(parsed);
        }
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  // --- SAVE TO LOCALSTORAGE ---
  const saveGuides = useCallback((updatedGuides: Guide[]) => {
    setGuides(updatedGuides);
    try {
      localStorage.setItem('implementation-guides', JSON.stringify(updatedGuides));
    } catch {
      // ignore storage errors
    }
  }, []);

  // --- DISPLAYED GUIDES ---
  const displayedGuides = sampleDataOn && guides.length === 0 ? SAMPLE_GUIDES : guides;

  const filteredGuides = displayedGuides.filter((g) => {
    const matchesSearch = !searchQuery || (g?.title?.toLowerCase() || '').includes(searchQuery.toLowerCase()) || (g?.topic?.toLowerCase() || '').includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || g?.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  // --- GENERATE GUIDE ---
  const handleGenerateGuide = async () => {
    if (!formData.topic.trim()) {
      setErrorMessage('Please enter a topic for the guide.');
      return;
    }
    setErrorMessage('');
    setIsGenerating(true);
    setGenerationPhase('researching');
    setActiveAgentId(GUIDE_ORCHESTRATOR_ID);

    const message = `Create a comprehensive implementation guide for the following:
Topic: ${formData.topic}
Scope: ${formData.scope || 'General implementation guide'}
Target Audience: ${formData.audience}
Key Specifications: ${formData.specifications || 'Standard best practices'}
Special Instructions: ${formData.instructions || 'None'}`;

    const phaseTimer = setTimeout(() => setGenerationPhase('writing'), 8000);

    try {
      const result = await callAIAgent(message, GUIDE_ORCHESTRATOR_ID);
      clearTimeout(phaseTimer);

      if (result?.success) {
        const rawData = result?.response?.result;
        const parsedData = typeof rawData === 'string' ? (() => { try { return JSON.parse(rawData); } catch { return {}; } })() : (rawData || {});

        const newGuide: Guide = {
          id: generateId(),
          title: parsedData?.title || `${formData.topic} Implementation Guide`,
          topic: formData.topic,
          scope: formData.scope,
          audience: formData.audience,
          specifications: formData.specifications,
          instructions: formData.instructions,
          overview: parsedData?.overview || '',
          prerequisites: parsedData?.prerequisites || '',
          stepByStepProcedure: parsedData?.step_by_step_procedure || '',
          validation: parsedData?.validation || '',
          troubleshooting: parsedData?.troubleshooting || '',
          researchSources: parsedData?.research_sources || '',
          diagrams: [],
          diagramDescription: '',
          diagramType: '',
          diagramElements: '',
          pdfUrl: Array.isArray(result?.module_outputs?.artifact_files) ? (result.module_outputs.artifact_files[0]?.file_url || null) : null,
          status: 'complete',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const updated = [newGuide, ...guides];
        saveGuides(updated);
        setCurrentGuide(newGuide);
        setCreatorPhase('result');
        setGenerationPhase('complete');
      } else {
        setErrorMessage(result?.error || 'Failed to generate guide. Please try again.');
        setGenerationPhase('idle');
      }
    } catch {
      setErrorMessage('An unexpected error occurred. Please try again.');
      setGenerationPhase('idle');
    }

    setIsGenerating(false);
    setActiveAgentId(null);
  };

  // --- GENERATE DIAGRAMS ---
  const handleGenerateDiagrams = async () => {
    if (!currentGuide) return;
    setIsDiagramGenerating(true);
    setActiveAgentId(DIAGRAM_GENERATOR_ID);
    setErrorMessage('');

    const message = `Based on the following implementation guide, generate process flowcharts and architecture diagrams:

Title: ${currentGuide?.title || ''}
Overview: ${currentGuide?.overview || ''}
Steps: ${currentGuide?.stepByStepProcedure || ''}
Prerequisites: ${currentGuide?.prerequisites || ''}`;

    try {
      const result = await callAIAgent(message, DIAGRAM_GENERATOR_ID);

      if (result?.success) {
        const rawData = result?.response?.result;
        const parsedData = typeof rawData === 'string' ? (() => { try { return JSON.parse(rawData); } catch { return {}; } })() : (rawData || {});

        const artifactFiles = result?.module_outputs?.artifact_files;
        const imageUrls = Array.isArray(artifactFiles) ? artifactFiles.map((f: any) => f?.file_url).filter(Boolean) : [];

        const updatedGuide: Guide = {
          ...currentGuide,
          diagrams: [...(Array.isArray(currentGuide?.diagrams) ? currentGuide.diagrams : []), ...imageUrls],
          diagramDescription: parsedData?.diagram_description || currentGuide?.diagramDescription || '',
          diagramType: parsedData?.diagram_type || currentGuide?.diagramType || '',
          diagramElements: parsedData?.diagram_elements || currentGuide?.diagramElements || '',
          updatedAt: new Date().toISOString(),
        };

        setCurrentGuide(updatedGuide);
        const updated = guides.map((g) => g.id === updatedGuide.id ? updatedGuide : g);
        saveGuides(updated);
      } else {
        setErrorMessage(result?.error || 'Failed to generate diagrams. Please try again.');
      }
    } catch {
      setErrorMessage('An unexpected error occurred while generating diagrams.');
    }

    setIsDiagramGenerating(false);
    setActiveAgentId(null);
  };

  // --- UPDATE GUIDE FIELD (EDIT MODE) ---
  const handleContentChange = (fieldKey: string, value: string) => {
    if (!currentGuide) return;
    const updatedGuide = { ...currentGuide, [fieldKey]: value, updatedAt: new Date().toISOString() };
    setCurrentGuide(updatedGuide);
    const updated = guides.map((g) => g.id === updatedGuide.id ? updatedGuide : g);
    saveGuides(updated);
  };

  // --- DELETE GUIDE ---
  const handleDeleteGuide = (guideId: string) => {
    const updated = guides.filter((g) => g.id !== guideId);
    saveGuides(updated);
    if (currentGuide?.id === guideId) {
      setCurrentGuide(null);
      setCurrentView('dashboard');
    }
  };

  // --- OPEN GUIDE DETAIL ---
  const handleOpenGuide = (guide: Guide) => {
    setCurrentGuide(guide);
    setIsEditing(false);
    setErrorMessage('');
    setCurrentView('detail');
    setActiveTab('overview');
  };

  // --- EXPORT PDF ---
  const handleExportPdf = () => {
    if (currentGuide?.pdfUrl) {
      window.open(currentGuide.pdfUrl, '_blank');
    } else {
      setErrorMessage('PDF file is not available for this guide.');
    }
  };

  // --- RESET CREATOR ---
  const handleNewGuide = () => {
    setFormData({ topic: '', scope: '', audience: 'Developers', specifications: '', instructions: '' });
    setCreatorPhase('form');
    setCurrentGuide(null);
    setIsEditing(false);
    setErrorMessage('');
    setGenerationPhase('idle');
    setCurrentView('creator');
  };

  // --- GUIDE PREVIEW (inline) ---
  function renderGuidePreview() {
    if (!currentGuide) return null;

    const sections = [
      { key: 'overview', title: 'Overview', content: currentGuide?.overview || '', icon: <FiEye className="w-4 h-4 text-muted-foreground" /> },
      { key: 'prerequisites', title: 'Prerequisites', content: currentGuide?.prerequisites || '', icon: <FiCheckCircle className="w-4 h-4 text-muted-foreground" /> },
      { key: 'stepByStepProcedure', title: 'Step-by-Step Procedure', content: currentGuide?.stepByStepProcedure || '', icon: <FiFileText className="w-4 h-4 text-muted-foreground" /> },
      { key: 'validation', title: 'Validation', content: currentGuide?.validation || '', icon: <FiCheckCircle className="w-4 h-4 text-muted-foreground" /> },
      { key: 'troubleshooting', title: 'Troubleshooting', content: currentGuide?.troubleshooting || '', icon: <FiAlertCircle className="w-4 h-4 text-muted-foreground" /> },
      { key: 'researchSources', title: 'Research Sources', content: currentGuide?.researchSources || '', icon: <FiBook className="w-4 h-4 text-muted-foreground" /> },
    ];

    const visibleSections = sections.filter((s) => s.content || isEditing);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <h2 className="font-serif font-bold text-xl tracking-tight text-foreground">{currentGuide?.title || 'Untitled Guide'}</h2>
          <Button variant="outline" size="sm" className="text-xs border-border shadow-none" onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? <><FiEye className="w-3 h-3 mr-1" /> Preview</> : <><FiEdit3 className="w-3 h-3 mr-1" /> Edit</>}
          </Button>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4 flex-wrap">
          <span>{currentGuide?.audience || 'General'}</span>
          <Separator orientation="vertical" className="h-3" />
          <span>{formatDate(currentGuide?.createdAt || '')}</span>
          {currentGuide?.updatedAt && currentGuide.updatedAt !== currentGuide.createdAt && (
            <>
              <Separator orientation="vertical" className="h-3" />
              <span>Updated {formatDate(currentGuide.updatedAt)}</span>
            </>
          )}
          <Separator orientation="vertical" className="h-3" />
          <Badge variant="outline" className={`text-[10px] border shadow-none ${getStatusColor(currentGuide?.status || 'draft')}`}>{currentGuide?.status || 'draft'}</Badge>
        </div>

        {visibleSections.length > 0 ? (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start flex-wrap h-auto gap-0 bg-secondary border border-border shadow-none p-0">
              {visibleSections.map((s) => (
                <TabsTrigger key={s.key} value={s.key} className="text-xs data-[state=active]:bg-card data-[state=active]:text-foreground shadow-none px-3 py-2">
                  {s.title}
                </TabsTrigger>
              ))}
            </TabsList>
            {visibleSections.map((s) => (
              <TabsContent key={s.key} value={s.key} className="mt-4">
                <GuideSection
                  title={s.title}
                  content={s.content}
                  icon={s.icon}
                  isEditing={isEditing}
                  fieldKey={s.key}
                  onContentChange={handleContentChange}
                />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <div className="border border-dashed border-border p-8 text-center">
            <FiFileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">This guide has no content yet. It may be a draft.</p>
          </div>
        )}
      </div>
    );
  }

  // --- DIAGRAM GALLERY (inline) ---
  function renderDiagramGallery() {
    if (!currentGuide) return null;
    const diagrams = Array.isArray(currentGuide?.diagrams) ? currentGuide.diagrams : [];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-bold text-sm tracking-tight flex items-center gap-2">
            <FiImage className="w-4 h-4" />
            Diagrams
          </h3>
          <Button
            variant="outline"
            size="sm"
            className="text-xs border-border shadow-none"
            onClick={handleGenerateDiagrams}
            disabled={isDiagramGenerating}
          >
            {isDiagramGenerating ? (
              <><FiLoader className="w-3 h-3 mr-1 animate-spin" /> Generating...</>
            ) : diagrams.length > 0 ? (
              <><FiRefreshCw className="w-3 h-3 mr-1" /> Regenerate</>
            ) : (
              <><FiImage className="w-3 h-3 mr-1" /> Generate</>
            )}
          </Button>
        </div>

        {currentGuide?.diagramDescription && (
          <div className="text-xs text-muted-foreground p-3 bg-secondary border border-border">
            {currentGuide?.diagramType && <p><span className="font-medium">Type:</span> {currentGuide.diagramType}</p>}
            <p className="mt-1"><span className="font-medium">Description:</span> {currentGuide.diagramDescription}</p>
            {currentGuide?.diagramElements && (
              <p className="mt-1"><span className="font-medium">Elements:</span> {currentGuide.diagramElements}</p>
            )}
          </div>
        )}

        {isDiagramGenerating && (
          <div className="flex items-center gap-3 p-4 border border-border bg-secondary">
            <FiLoader className="w-4 h-4 animate-spin text-foreground" />
            <span className="text-sm text-muted-foreground">Generating diagrams from guide content...</span>
          </div>
        )}

        {diagrams.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {diagrams.map((url, idx) => (
              <div
                key={idx}
                className="border border-border bg-card cursor-pointer hover:border-foreground/40 transition-colors overflow-hidden"
                onClick={() => {
                  setZoomImage(url);
                  setZoomOpen(true);
                }}
              >
                <img src={url} alt={`Diagram ${idx + 1}`} className="w-full h-auto object-contain" />
                <div className="p-2 text-xs text-muted-foreground border-t border-border">
                  Diagram {idx + 1} -- Click to zoom
                </div>
              </div>
            ))}
          </div>
        ) : !isDiagramGenerating ? (
          <div className="border border-dashed border-border p-6 text-center">
            <FiImage className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No diagrams yet. Click "Generate" to create visual aids.</p>
          </div>
        ) : null}
      </div>
    );
  }

  // --- DASHBOARD VIEW ---
  function renderDashboard() {
    return (
      <div className="space-y-6">
        <Card className="border border-border shadow-none bg-card cursor-pointer hover:bg-secondary transition-colors" onClick={handleNewGuide}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0">
              <FiPlusCircle className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-bold text-lg tracking-tight text-foreground">Create New Guide</h3>
              <p className="text-sm text-muted-foreground mt-1">Generate a comprehensive implementation guide with AI-powered research and writing.</p>
            </div>
            <FiChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif font-bold text-lg tracking-tight text-foreground flex items-center gap-2">
              <FiClock className="w-4 h-4" />
              Guide History
            </h2>
            <span className="text-xs text-muted-foreground">{filteredGuides.length} guide{filteredGuides.length !== 1 ? 's' : ''}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search guides by title or topic..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 border-border shadow-none text-sm"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-36 border-border shadow-none text-sm">
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent className="border-border shadow-none">
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
                <SelectItem value="generating">Generating</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filteredGuides.length === 0 ? (
            <Card className="border border-dashed border-border shadow-none">
              <CardContent className="p-10 text-center">
                <FiFileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-serif font-semibold text-base text-foreground mb-1">No guides yet</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {sampleDataOn ? 'No guides match your search criteria.' : 'Create your first implementation guide to get started. Toggle "Sample Data" in the header to see example guides.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredGuides.map((guide) => (
                <Card
                  key={guide.id}
                  className="border border-border shadow-none hover:bg-secondary/50 transition-colors cursor-pointer"
                  onClick={() => handleOpenGuide(guide)}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-serif font-semibold text-sm tracking-tight truncate text-foreground">{guide?.title || 'Untitled Guide'}</h3>
                        <Badge variant="outline" className={`text-[10px] border shadow-none flex-shrink-0 ${getStatusColor(guide?.status || 'draft')}`}>{guide?.status || 'draft'}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="truncate">{guide?.topic || 'No topic'}</span>
                        <span className="flex-shrink-0">{formatDate(guide?.createdAt || '')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {Array.isArray(guide?.diagrams) && guide.diagrams.length > 0 && (
                        <FiImage className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      {guide?.pdfUrl && (
                        <FiDownload className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 shadow-none"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGuide(guide.id);
                        }}
                      >
                        <FiTrash2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <FiChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <AgentStatusPanel activeAgentId={activeAgentId} />
      </div>
    );
  }

  // --- CREATOR VIEW ---
  function renderCreator() {
    if (isGenerating) {
      return <GuideLoadingSkeleton phase={generationPhase} />;
    }

    if (creatorPhase === 'result' && currentGuide) {
      return (
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="sm" className="shadow-none" onClick={() => { setCreatorPhase('form'); setCurrentGuide(null); setErrorMessage(''); }}>
              <FiArrowLeft className="w-4 h-4 mr-1" /> Back to Form
            </Button>
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 p-3 border border-red-300 bg-red-50 text-red-800 text-sm">
              <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
              <button onClick={() => setErrorMessage('')} className="ml-auto"><FiX className="w-4 h-4" /></button>
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-0">
              <Card className="border border-border shadow-none">
                <CardContent className="p-6">
                  {renderGuidePreview()}
                </CardContent>
              </Card>
            </div>
            <div className="w-full lg:w-80 space-y-4 flex-shrink-0">
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" className="w-full text-xs border-border shadow-none justify-start" onClick={handleExportPdf}>
                  <FiDownload className="w-3 h-3 mr-2" /> Export PDF
                </Button>
              </div>
              {renderDiagramGallery()}
              <AgentStatusPanel activeAgentId={activeAgentId} />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h2 className="font-serif font-bold text-xl tracking-tight text-foreground">Create Implementation Guide</h2>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Provide the details below and our AI agents will research and write a comprehensive guide.</p>
        </div>

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 mb-4 border border-red-300 bg-red-50 text-red-800 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')} className="ml-auto"><FiX className="w-4 h-4" /></button>
          </div>
        )}

        <Card className="border border-border shadow-none">
          <CardContent className="p-6 space-y-5">
            <div>
              <Label htmlFor="topic" className="text-sm font-medium text-foreground mb-1.5 block">Topic *</Label>
              <Input
                id="topic"
                placeholder="e.g., Kubernetes Cluster Setup, CI/CD Pipeline, Database Migration"
                value={formData.topic}
                onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                className="border-border shadow-none"
              />
            </div>

            <div>
              <Label htmlFor="scope" className="text-sm font-medium text-foreground mb-1.5 block">Scope</Label>
              <Textarea
                id="scope"
                placeholder="Describe the scope and boundaries of this guide..."
                value={formData.scope}
                onChange={(e) => setFormData(prev => ({ ...prev, scope: e.target.value }))}
                rows={3}
                className="border-border shadow-none"
              />
            </div>

            <div>
              <Label htmlFor="audience" className="text-sm font-medium text-foreground mb-1.5 block">Target Audience</Label>
              <Select value={formData.audience} onValueChange={(val) => setFormData(prev => ({ ...prev, audience: val }))}>
                <SelectTrigger className="border-border shadow-none">
                  <SelectValue placeholder="Select audience" />
                </SelectTrigger>
                <SelectContent className="border-border shadow-none">
                  <SelectItem value="Developers">Developers</SelectItem>
                  <SelectItem value="DevOps Engineers">DevOps Engineers</SelectItem>
                  <SelectItem value="System Administrators">System Administrators</SelectItem>
                  <SelectItem value="Business Analysts">Business Analysts</SelectItem>
                  <SelectItem value="General">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="specifications" className="text-sm font-medium text-foreground mb-1.5 block">Key Specifications</Label>
              <Textarea
                id="specifications"
                placeholder="List key technologies, tools, or requirements..."
                value={formData.specifications}
                onChange={(e) => setFormData(prev => ({ ...prev, specifications: e.target.value }))}
                rows={3}
                className="border-border shadow-none"
              />
            </div>

            <div>
              <Label htmlFor="instructions" className="text-sm font-medium text-foreground mb-1.5 block">Special Instructions</Label>
              <Textarea
                id="instructions"
                placeholder="Any specific requirements or focus areas..."
                value={formData.instructions}
                onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                rows={3}
                className="border-border shadow-none"
              />
            </div>

            <Button
              className="w-full shadow-none font-medium"
              onClick={handleGenerateGuide}
              disabled={isGenerating || !formData.topic.trim()}
            >
              <FiZap className="w-4 h-4 mr-2" />
              Generate Guide
            </Button>
          </CardContent>
        </Card>

        <div className="mt-6">
          <AgentStatusPanel activeAgentId={activeAgentId} />
        </div>
      </div>
    );
  }

  // --- DETAIL VIEW ---
  function renderDetail() {
    if (!currentGuide) {
      return (
        <div className="text-center p-10">
          <p className="text-muted-foreground">No guide selected.</p>
          <Button variant="outline" className="mt-4 shadow-none border-border" onClick={() => setCurrentView('dashboard')}>Back to Dashboard</Button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="shadow-none" onClick={() => { setCurrentView('dashboard'); setErrorMessage(''); }}>
            <FiArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
        </div>

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 border border-red-300 bg-red-50 text-red-800 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')} className="ml-auto"><FiX className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 min-w-0">
            <Card className="border border-border shadow-none">
              <CardContent className="p-6">
                {renderGuidePreview()}
              </CardContent>
            </Card>
          </div>
          <div className="w-full lg:w-80 space-y-4 flex-shrink-0">
            <Card className="border border-border shadow-none">
              <CardHeader className="py-3 px-4">
                <CardTitle className="font-serif text-sm tracking-tight">Guide Info</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Topic</span>
                  <span className="font-medium text-foreground truncate ml-2 max-w-[140px]">{currentGuide?.topic || 'N/A'}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span>Audience</span>
                  <span className="font-medium text-foreground">{currentGuide?.audience || 'General'}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span>Created</span>
                  <span className="font-medium text-foreground">{formatDate(currentGuide?.createdAt || '')}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span>Updated</span>
                  <span className="font-medium text-foreground">{formatDate(currentGuide?.updatedAt || '')}</span>
                </div>
                <Separator />
                <div className="flex justify-between items-center">
                  <span>Status</span>
                  <Badge variant="outline" className={`text-[10px] border shadow-none ${getStatusColor(currentGuide?.status || 'draft')}`}>{currentGuide?.status || 'draft'}</Badge>
                </div>
                {currentGuide?.scope && (
                  <>
                    <Separator />
                    <div>
                      <span className="block mb-1">Scope</span>
                      <span className="font-medium text-foreground text-[11px] leading-relaxed">{currentGuide.scope}</span>
                    </div>
                  </>
                )}
                {currentGuide?.specifications && (
                  <>
                    <Separator />
                    <div>
                      <span className="block mb-1">Specifications</span>
                      <span className="font-medium text-foreground text-[11px] leading-relaxed">{currentGuide.specifications}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="w-full text-xs border-border shadow-none justify-start" onClick={handleExportPdf}>
                <FiDownload className="w-3 h-3 mr-2" /> Export PDF
              </Button>
            </div>

            {renderDiagramGallery()}
            <AgentStatusPanel activeAgentId={activeAgentId} />
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER ---
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        <Sidebar
          currentView={currentView}
          setCurrentView={setCurrentView}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          onNewGuide={handleNewGuide}
        />

        <div className="lg:ml-64 min-h-screen flex flex-col">
          <header className="sticky top-0 z-20 bg-card border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <FiMenu className="w-5 h-5 text-foreground" />
              </button>
              <h2 className="font-serif font-bold text-base tracking-tight text-foreground">
                {currentView === 'dashboard' ? 'Dashboard' : currentView === 'creator' ? 'New Guide' : 'Guide Detail'}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>
              <div className="w-8 h-8 bg-secondary border border-border flex items-center justify-center flex-shrink-0">
                <FiUser className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
            {currentView === 'dashboard' && renderDashboard()}
            {currentView === 'creator' && renderCreator()}
            {currentView === 'detail' && renderDetail()}
          </main>
        </div>

        <ImageZoomModal imageUrl={zoomImage} isOpen={zoomOpen} onClose={() => setZoomOpen(false)} />
      </div>
    </ErrorBoundary>
  );
}
