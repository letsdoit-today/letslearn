import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Beaker,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Calculator,
  Atom,
  Dna,
  PanelLeftClose,
  PanelLeftOpen,
  Mail,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Link, useLocation } from 'react-router-dom';
import { cn, normalizePath } from '@/lib/utils';
import Demos, { Demo } from '@/lib/Meta';
import { getHubByTopicSlug, hubs } from '@/lib/hubs';
import { topicTitleBySlug } from '@/lib/hubConfig';
import { stageOrder } from '@/lib/site';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const CONTACT = {
  email: 'justdoit@letsdoit.today',
  qrSrc: '/wechat-qr.png',
  qrAlt: '扫码添加作者微信的二维码',
} as const;

interface LayoutProps {
  children: React.ReactNode;
}

interface TopicGroup {
  slug: string;
  title: string;
  demos: Demo[];
}

interface SubjectGroup {
  id: string;
  title: string;
  icon: LucideIcon;
  items: Demo[];
}

interface StageSubject extends SubjectGroup {
  topics: TopicGroup[];
}

interface StageGroup {
  stage: string;
  subjects: StageSubject[];
  total: number;
}

// 分组键用章节 slug（而非标题）：拆章后两个学段可以有同名章节，标题作键会把它们并成一组
const groupByTopic = (items: Demo[]): TopicGroup[] => {
  const map = new Map<string, Demo[]>();
  items.forEach((item) => {
    const topicSlug = item.topicSlug || 'other';
    if (!map.has(topicSlug)) map.set(topicSlug, []);
    map.get(topicSlug)!.push(item);
  });
  return Array.from(map.entries()).map(([slug, demos]) => ({
    slug,
    title: topicTitleBySlug(slug) ?? '其他',
    demos,
  }));
};

// 学段是手风琴分组头，不参与缩进：它的子级（学科）与它左对齐，缩进从学科这一层开始。
// 学段内没有成员的学科不渲染：高中目前只有物理，数学、化学、生物都不会出现空分支
const buildStageGroups = (subjects: SubjectGroup[]): StageGroup[] =>
  stageOrder.map((stage) => {
    const stageSubjects = subjects
      .map((subject) => ({
        ...subject,
        items: subject.items.filter((item) => item.stage === stage),
      }))
      .filter((subject) => subject.items.length > 0)
      .map((subject) => ({ ...subject, topics: groupByTopic(subject.items) }));
    return {
      stage,
      subjects: stageSubjects,
      total: stageSubjects.reduce((sum, subject) => sum + subject.items.length, 0),
    };
  }).filter((group) => group.total > 0);

interface NavTarget {
  stage: string;
  subjectKey: string;
  topicKey: string;
}

// 章节 hub 页在导航里没有独立条目，但能反查它所属的学段与章节，所以同样可以定位到具体链路
const resolveNavTarget = (path: string): NavTarget | null => {
  const demo = Demos.find((item) => normalizePath(item.path) === normalizePath(path));
  if (demo) {
    return {
      stage: demo.stage,
      subjectKey: `${demo.stage}:${demo.category}`,
      topicKey: `${demo.stage}:${demo.category}:${demo.topicSlug || 'other'}`,
    };
  }
  const hub = hubs.find((item) => normalizePath(item.path) === normalizePath(path));
  if (hub) {
    return {
      stage: hub.stage,
      subjectKey: `${hub.stage}:${hub.category}`,
      topicKey: `${hub.stage}:${hub.category}:${hub.slug}`,
    };
  }
  return null;
};

const ALL_SUBJECT_KEYS = Array.from(
  new Set(Demos.map((item) => `${item.stage}:${item.category}`)),
);
const ALL_TOPIC_KEYS = Array.from(
  new Set(Demos.map((item) => `${item.stage}:${item.category}:${item.topicSlug || 'other'}`)),
);

// 除当前页面所在的那一条链路之外，其余学科与章节一律收拢
const collapsedKeysFor = (target: NavTarget | null) => ({
  subjects: ALL_SUBJECT_KEYS.filter((key) => key !== target?.subjectKey),
  topics: ALL_TOPIC_KEYS.filter((key) => key !== target?.topicKey),
});

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const path = location.pathname;
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  // 学段是互斥手风琴：同时只展开一个学段，默认展开初中；学科与章节各自独立折叠
  const [openStage, setOpenStage] = useState<string>(
    () => resolveNavTarget(location.pathname)?.stage ?? stageOrder[0],
  );
  const [collapsedSubjects, setCollapsedSubjects] = useState<string[]>(
    () => collapsedKeysFor(resolveNavTarget(location.pathname)).subjects,
  );
  const [collapsedTopics, setCollapsedTopics] = useState<string[]>(
    () => collapsedKeysFor(resolveNavTarget(location.pathname)).topics,
  );
  const [qrOpen, setQrOpen] = useState(false);
  const qrTriggerRef = useRef<HTMLButtonElement>(null);
  const qrDialogRef = useRef<HTMLDivElement>(null);

  const closeQr = () => {
    setQrOpen(false);
    qrTriggerRef.current?.focus();
  };

  const sidebarOpen = isDesktop ? desktopOpen : mobileOpen;

  const toggleSidebar = () => {
    if (isDesktop) {
      setDesktopOpen(prev => !prev);
    } else {
      setMobileOpen(prev => !prev);
    }
  };

  const closeMobileSidebar = () => {
    if (!isDesktop) {
      setMobileOpen(false);
    }
  };

  // 面包屑三段：首页 / 章节 hub（仅当该 topic 有 hub 页）/ 当前页
  const getBreadcrumb = () => {
    const demo = Demos.find(d => normalizePath(d.path) === normalizePath(path));
    if (demo) {
      const hub = getHubByTopicSlug(demo.topicSlug);
      return {
        hub: hub
          ? { path: hub.path, label: `${hub.stage}${hub.categoryLabel}${hub.topic}` }
          : null,
        current: demo.name,
      };
    }
    const hub = hubs.find(item => normalizePath(item.path) === normalizePath(path));
    if (hub) {
      return {
        hub: null,
        current: `${hub.stage}${hub.categoryLabel}${hub.topic}`,
      };
    }
    return { hub: null, current: '' };
  };

  const breadcrumb = getBreadcrumb();

  const toggleCollapsed = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    key: string,
  ) => {
    setter(prev =>
      prev.includes(key)
        ? prev.filter(item => item !== key)
        : [...prev, key]
    );
  };

  const toggleStage = (stage: string) => setOpenStage(prev => (prev === stage ? '' : stage));
  const toggleSubject = (subjectKey: string) => toggleCollapsed(setCollapsedSubjects, subjectKey);
  const toggleTopic = (topicKey: string) => toggleCollapsed(setCollapsedTopics, topicKey);

  // 进入某个页面时，只展开它所在的学段、学科与章节，其余分组全部收拢，避免折叠后看不到当前位置
  useEffect(() => {
    const target = resolveNavTarget(path);
    if (target) setOpenStage(target.stage);
    const next = collapsedKeysFor(target);
    setCollapsedSubjects(next.subjects);
    setCollapsedTopics(next.topics);
  }, [path]);

  // 二维码放大浮层：Esc 关闭，打开时把焦点移入浮层
  useEffect(() => {
    if (!qrOpen) return;
    qrDialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeQr();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [qrOpen]);

  const menuGroups = [
    {
      id: 'math',
      title: '数学',
      icon: Calculator,
      items: [] as Demo[]
    },
    {
      id: 'physics',
      title: '物理',
      icon: Atom,
      items: [] as Demo[]
    },
    {
      id: 'chemistry',
      title: '化学',
      icon: FlaskConical,
      items: [] as Demo[]
    },
    {
      id: 'biology',
      title: '生物',
      icon: Dna,
      items: [] as Demo[]
    }
  ];

  menuGroups.forEach(group => {
      group.items = Demos.filter(d => d.category === group.id);
  });

  const stageGroups = buildStageGroups(menuGroups);

  return (
    <div className="h-dvh overflow-hidden bg-background flex">
      {/* Backdrop (mobile only) */}
      {!isDesktop && mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside 
        className={cn(
          "border-r bg-card flex flex-col transition-all duration-300 ease-in-out overflow-hidden h-dvh",
          "fixed inset-y-0 left-0 z-50 w-64 shadow-xl",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:static md:inset-auto md:z-auto md:shadow-none md:translate-x-0",
          desktopOpen ? "md:w-64" : "md:w-0"
        )}
      >
        <div className="h-14 flex items-center px-6 border-b whitespace-nowrap">
          <Link to="/" className="font-bold text-lg flex items-center gap-2">
            <Beaker className="w-5 h-5 text-primary" />
            一块学吧!
          </Link>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <Link to="/" onClick={closeMobileSidebar}>
            <Button variant={path === '/' ? "secondary" : "ghost"} className="w-full justify-start mb-4">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              首页
            </Button>
          </Link>
          
          {stageGroups.map((stageGroup) => {
            const stageExpanded = openStage === stageGroup.stage;

            return (
              <div key={stageGroup.stage} className="mb-2">
                <Button
                  variant="ghost"
                  className="w-full justify-between hover:bg-transparent px-2 font-semibold text-muted-foreground"
                  onClick={() => toggleStage(stageGroup.stage)}
                >
                  <span className="flex items-center">
                    {stageGroup.stage}
                    <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                      {stageGroup.total}
                    </span>
                  </span>
                  {stageExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </Button>

                {stageExpanded && (
                  <div className="mt-1 space-y-1">
                    {stageGroup.subjects.map((subject) => {
                      const subjectKey = `${stageGroup.stage}:${subject.id}`;
                      const subjectExpanded = !collapsedSubjects.includes(subjectKey);

                      return (
                        <div key={subject.id} className="space-y-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-between px-2 h-7 text-xs font-semibold text-muted-foreground hover:bg-muted/60"
                            onClick={() => toggleSubject(subjectKey)}
                          >
                            <span className="flex min-w-0 items-center">
                              <subject.icon className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                              <span className="truncate">{subject.title}</span>
                              <span className="ml-1.5 text-[11px] font-normal text-muted-foreground/70">
                                {subject.items.length}
                              </span>
                            </span>
                            {subjectExpanded ? (
                              <ChevronDown className="w-3 h-3 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3 h-3 shrink-0" />
                            )}
                          </Button>

                          {subjectExpanded && (
                            <div className="mt-1 ml-4 space-y-1 border-l pl-2">
                              {subject.topics.map((topic) => {
                                const topicKey = `${subjectKey}:${topic.slug}`;
                                const isCollapsible = subject.topics.length > 1;
                                const isExpanded = !collapsedTopics.includes(topicKey);

                                return (
                                  <div key={topicKey} className="space-y-1">
                                    {isCollapsible && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-between px-2 h-7 text-xs font-medium text-muted-foreground hover:bg-muted/60"
                                        onClick={() => toggleTopic(topicKey)}
                                      >
                                        <span className="truncate">{topic.title}</span>
                                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground/70">
                                          {topic.demos.length}
                                          {isExpanded ? (
                                            <ChevronDown className="w-3 h-3" />
                                          ) : (
                                            <ChevronRight className="w-3 h-3" />
                                          )}
                                        </span>
                                      </Button>
                                    )}

                                    {(!isCollapsible || isExpanded) && (
                                      <div className={cn("space-y-1", isCollapsible && "ml-2")}>
                                        {topic.demos.map((item) => (
                                          <Link key={item.path} to={item.path} onClick={closeMobileSidebar}>
                                            <Button
                                              variant={normalizePath(path) === normalizePath(item.path) ? "secondary" : "ghost"}
                                              size="sm"
                                              className={cn("w-full justify-start", normalizePath(path) === normalizePath(item.path) && "bg-secondary")}
                                            >
                                              <item.icon className="w-4 h-4 mr-2" />
                                              <span className="truncate">{item.name}</span>
                                            </Button>
                                          </Link>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        {/* 联系我：二维码缩略图，点击放大供扫码 */}
        <div className="p-3 border-t mt-auto">
          <button
            ref={qrTriggerRef}
            type="button"
            onClick={() => setQrOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={qrOpen}
            className="flex w-full items-center gap-3 rounded-md p-1 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <img
              src={CONTACT.qrSrc}
              alt={CONTACT.qrAlt}
              width={64}
              height={64}
              loading="eager"
              className="h-16 w-16 shrink-0 rounded-md border bg-white object-contain"
            />
            <div className="min-w-0 text-sm">
              <div className="font-medium">联系我</div>
              <div className="text-[11px] text-muted-foreground">扫码加微信</div>
              <div className="truncate text-[11px] text-muted-foreground" title={CONTACT.email}>
                {CONTACT.email}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        {/* Top Header */}
        <header className="h-14 border-b bg-card flex items-center justify-between px-3 sm:px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
             <Button 
               variant="ghost" 
               size="icon" 
               onClick={toggleSidebar}
               title={sidebarOpen ? "隐藏侧边栏" : "显示侧边栏"}
             >
               {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
             </Button>
             
             {/* Breadcrumb Navigation */}
             <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/">首页</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {breadcrumb.hub ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link to={breadcrumb.hub.path}>{breadcrumb.hub.label}</Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  </>
                ) : null}
                {breadcrumb.current ? (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{breadcrumb.current}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                ) : null}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          
          {/* <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon">
              <User className="w-5 h-5" />
            </Button>
          </div> */}
        </header>

        {/* Content */}
        <div data-shell-content className="flex-1 p-3 sm:p-6 overflow-auto">
          {children}
        </div>
      </main>

      {/* 二维码放大浮层：层级高于移动端抽屉的 z-50 */}
      {qrOpen && (
        <div
          ref={qrDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="联系作者"
          tabIndex={-1}
          onClick={closeQr}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-xs rounded-lg border bg-popover p-6 text-center shadow-lg">
            <img
              src={CONTACT.qrSrc}
              alt={CONTACT.qrAlt}
              width={240}
              height={240}
              className="mx-auto h-60 w-60 rounded-md bg-white object-contain"
            />
            <div className="mt-4 text-sm font-medium">扫码添加微信</div>
            <div className="mt-1 text-xs text-muted-foreground">
              手机上长按二维码保存到相册，再用微信「扫一扫」从相册识别
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              <span>{CONTACT.email}</span>
            </div>
            <div className="mt-3 text-[11px] text-muted-foreground/70">点击任意处关闭</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;