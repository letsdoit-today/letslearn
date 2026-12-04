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
import { getHubByTopic, hubs } from '@/lib/hubs';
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
  title: string;
  demos: Demo[];
}

const groupByTopic = (items: Demo[]): TopicGroup[] => {
  const map = new Map<string, Demo[]>();
  items.forEach((item) => {
    const topic = item.topic || '其他';
    if (!map.has(topic)) map.set(topic, []);
    map.get(topic)!.push(item);
  });
  return Array.from(map.entries()).map(([title, demos]) => ({ title, demos }));
};

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const path = location.pathname;
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['physics']);
  const [collapsedTopics, setCollapsedTopics] = useState<string[]>([]);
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
      const hub = getHubByTopic(demo.topic);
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

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => 
      prev.includes(groupId) 
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    );
  };

  const toggleTopic = (topicKey: string) => {
    setCollapsedTopics(prev =>
      prev.includes(topicKey)
        ? prev.filter(key => key !== topicKey)
        : [...prev, topicKey]
    );
  };

  // 进入某个演示页时，自动展开它所属的子类，避免子类折叠后看不到当前位置
  useEffect(() => {
    const demo = Demos.find(d => normalizePath(d.path) === normalizePath(path));
    if (!demo) return;
    const topicKey = `${demo.category}:${demo.topic || '其他'}`;
    setCollapsedTopics(prev =>
      prev.includes(topicKey) ? prev.filter(key => key !== topicKey) : prev
    );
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

  const groupedMenu = menuGroups.map(group => ({
    ...group,
    topics: groupByTopic(group.items),
  }));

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
          
          {groupedMenu.map((group) => (
            <div key={group.id} className="mb-2">
              <Button 
                variant="ghost" 
                className="w-full justify-between hover:bg-transparent px-2 font-semibold text-muted-foreground"
                onClick={() => toggleGroup(group.id)}
              >
                <span className="flex items-center">
                  <group.icon className="w-4 h-4 mr-2" />
                  {group.title}
                  {group.items.length > 0 && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                      {group.items.length}
                    </span>
                  )}
                </span>
                {expandedGroups.includes(group.id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </Button>
              
              {expandedGroups.includes(group.id) && (
                <div className="mt-1 ml-4 space-y-1 border-l pl-2">
                  {group.items.length > 0 ? (
                    group.topics.map((topic) => {
                      const topicKey = `${group.id}:${topic.title}`;
                      const isCollapsible = group.topics.length > 1;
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
                    })
                  ) : (
                    <div className="px-4 py-2 text-xs text-muted-foreground italic">
                      暂无内容
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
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