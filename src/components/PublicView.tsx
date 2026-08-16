import { useState, useEffect } from "react";
import { db } from "../firebase";
import { doc, getDoc, collection, getDocs, query, orderBy } from "firebase/firestore";
import {
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_TIMELINE,
  DEFAULT_SKILLS,
} from "../data/defaultData";
import { UserProfile, ProjectItem, TimelineItem, SkillItem } from "../types";
import { getGoogleDriveEmbedUrl } from "../utils/drive";
import { 
  Sparkles, 
  BookOpen, 
  Compass, 
  Target, 
  FolderGit2, 
  Calendar, 
  Award, 
  ChevronRight, 
  X, 
  ExternalLink,
  Play
} from "lucide-react";

export default function PublicView() {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [timeline, setTimeline] = useState<TimelineItem[]>(DEFAULT_TIMELINE);
  const [skills, setSkills] = useState<SkillItem[]>(DEFAULT_SKILLS);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        // 1. Profile
        const profileDoc = await getDoc(doc(db, "siteProfile", "main"));
        if (profileDoc.exists() && isMounted) {
          setProfile({ ...DEFAULT_PROFILE, ...(profileDoc.data() as UserProfile) });
        }

        // 2. Projects
        const projQuery = query(collection(db, "projects"), orderBy("order", "asc"));
        const projSnap = await getDocs(projQuery);
        if (!projSnap.empty && isMounted) {
          const list = await Promise.all(
            projSnap.docs.map(async (d) => {
              const data = d.data() as ProjectItem;
              // Load images from subcollection
              try {
                const imgSnap = await getDocs(collection(db, "projects", d.id, "projectImages"));
                const imgs = imgSnap.docs.map((i) => i.data().url as string);
                return { ...data, id: d.id, images: imgs.length > 0 ? imgs : (data.images || []) };
              } catch (e) {
                return { ...data, id: d.id };
              }
            })
          );
          setProjects(list);
        }

        // 3. Timeline
        const timeSnap = await getDocs(collection(db, "timeline"));
        if (!timeSnap.empty && isMounted) {
          const tList = timeSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as TimelineItem[];
          // Sort by order or year
          tList.sort((a, b) => (a.order || 0) - (b.order || 0));
          setTimeline(tList);
        }

        // 4. Skills
        const skillSnap = await getDocs(collection(db, "skills"));
        if (!skillSnap.empty && isMounted) {
          setSkills(skillSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as SkillItem[]);
        }
      } catch (err) {
        console.warn("Firestore fetch notice:", err);
        if (isMounted) {
          // Fall back seamlessly to default sample data
          setErrorMsg("");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500 tracking-wide">資料載入中，請稍候...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900 font-sans">
      {/* Top Banner if error */}
      {errorMsg && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-center text-xs">
          {errorMsg}
        </div>
      )}

      {/* Public Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center space-x-2.5 font-bold text-lg tracking-tight text-slate-900 hover:text-blue-600 transition">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-xs">
              {profile.name ? profile.name.slice(0, 1) : "吳"}
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight">
              {profile.name || "吳宥辰"} <span className="text-blue-600 font-medium text-sm">| 學習歷程</span>
            </span>
          </a>

          <nav className="flex items-center space-x-1 sm:space-x-6 text-sm font-medium text-slate-600">
            <a href="#about" className="px-3 py-1.5 rounded-lg hover:text-blue-600 hover:bg-slate-100/70 transition">
              關於我
            </a>
            <a href="#projects" className="px-3 py-1.5 rounded-lg hover:text-blue-600 hover:bg-slate-100/70 transition">
              作品集
            </a>
            <a href="#timeline" className="px-3 py-1.5 rounded-lg hover:text-blue-600 hover:bg-slate-100/70 transition">
              學習歷程
            </a>
            <a href="#skills" className="px-3 py-1.5 rounded-lg hover:text-blue-600 hover:bg-slate-100/70 transition">
              技能
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 pt-12 pb-10 md:pt-20 md:pb-16 w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
          <div className="md:col-span-8 bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider border border-blue-100/60">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{profile.school || "台南二中"} · {profile.grade || "一年級"}</span>
            </div>

            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-slate-400">
                HELLO, I'M
              </p>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
                <span className="text-blue-600">{profile.name}</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed italic pt-1">
                「{profile.bio || "喜歡透過科技與創作解決生活中的問題。"}」
              </p>
            </div>

            {profile.interests && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs sm:text-sm text-slate-600">
                <span className="font-semibold text-slate-800">興趣：</span>
                {profile.interests.split(/[,，、 ]+/).filter(Boolean).map((interest, idx) => (
                  <span key={idx} className="px-3 py-1 bg-slate-50 border border-slate-200/80 rounded-lg text-xs font-medium text-slate-700">
                    #{interest}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 active:scale-98 transition duration-150"
              >
                <span>查看我的作品</span>
                <ChevronRight className="w-4 h-4" />
              </a>
              <a
                href="#about"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50 active:scale-98 transition duration-150"
              >
                深入了解我
              </a>
            </div>
          </div>

          <div className="md:col-span-4 flex justify-center">
            <div className="w-52 h-52 sm:w-60 sm:h-60 md:w-full md:h-72 rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center p-3">
              <div className="w-full h-full rounded-2xl bg-linear-to-b from-blue-50 to-slate-100 border border-slate-100 overflow-hidden flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <span className="text-5xl font-black text-blue-500">
                      {profile.name ? profile.name.slice(0, 1) : "吳"}
                    </span>
                    <p className="text-xs text-blue-700/80 font-bold tracking-wide">{profile.school || "台南二中"}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="max-w-6xl mx-auto px-6 sm:px-8 py-10 md:py-14 w-full space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold flex items-center text-slate-900 tracking-tight">
            <span className="w-1.5 h-5 bg-blue-600 rounded-full mr-2.5 shrink-0"></span>
            關於我
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Box 1 */}
          <div className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 text-blue-600">
              <BookOpen className="w-4 h-4" />
              <h3 className="text-base font-bold text-slate-900">自我介紹與學習方向</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {profile.bio || "喜歡透過科技與創作解決生活中的問題。"}
            </p>
            {profile.learningDirection && (
              <div className="pt-3 border-t border-slate-100">
                <span className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  學習方向
                </span>
                <p className="text-sm text-slate-800 font-medium leading-relaxed">
                  {profile.learningDirection}
                </p>
              </div>
            )}
          </div>

          {/* Box 2 */}
          <div className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 text-blue-600">
              <Compass className="w-4 h-4" />
              <h3 className="text-base font-bold text-slate-900">目前學習與未來目標</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {profile.currentLearning && (
                <div className="text-xs space-y-1">
                  <span className="block text-2xs font-bold text-slate-400 uppercase tracking-wider">
                    正在學習
                  </span>
                  <p className="font-medium text-slate-800 text-xs sm:text-sm leading-relaxed">
                    {profile.currentLearning}
                  </p>
                </div>
              )}
              {profile.futureGoals && (
                <div className="text-xs space-y-1 sm:border-l sm:border-slate-100 sm:pl-4">
                  <span className="block text-2xs font-bold text-slate-400 uppercase tracking-wider">
                    未來目標
                  </span>
                  <p className="font-medium text-slate-800 text-xs sm:text-sm leading-relaxed">
                    {profile.futureGoals}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="max-w-6xl mx-auto px-6 sm:px-8 py-10 md:py-14 w-full space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold flex items-center text-slate-900 tracking-tight">
            <span className="w-1.5 h-5 bg-blue-600 rounded-full mr-2.5 shrink-0"></span>
            我的作品
          </h2>
          <span className="text-slate-400 text-xs font-medium">
            點擊卡片檢視完整成果與心得
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => (
            <div
              key={proj.id || proj.title}
              onClick={() => setSelectedProject(proj)}
              className="group bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5 transition duration-200 cursor-pointer flex flex-col"
            >
              <div className="h-44 sm:h-48 bg-slate-50 relative overflow-hidden flex items-center justify-center border-b border-slate-100">
                {proj.images && proj.images.length > 0 ? (
                  <img
                    src={proj.images[0]}
                    alt={proj.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 gap-2 p-4 text-center">
                    <FolderGit2 className="w-8 h-8 stroke-1 text-slate-300" />
                    <span className="text-xs font-medium text-slate-400">{proj.title}</span>
                  </div>
                )}
                {proj.category && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-blue-600 text-2xs font-bold uppercase tracking-wider shadow-2xs border border-slate-100">
                    {proj.category}
                  </span>
                )}
                {proj.videoUrl && (
                  <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white text-2xs font-semibold flex items-center gap-1">
                    <Play className="w-3 h-3 fill-current" /> 影片
                  </span>
                )}
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-2xs text-slate-400 font-medium">
                    <span>{proj.date || "2026"}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition leading-snug">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {proj.summary}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs font-semibold text-blue-600 group-hover:translate-x-1 transition duration-150">
                  <span>查看作品詳情</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Timeline & Skills Row */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 py-10 md:py-14 w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Timeline Column */}
          <div id="timeline" className="md:col-span-7 bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-xl font-bold flex items-center text-slate-900 tracking-tight">
              <span className="w-1.5 h-5 bg-blue-600 rounded-full mr-2.5 shrink-0"></span>
              學習歷程
            </h2>

            <div className="relative pl-5 border-l border-slate-200/80 space-y-7 ml-2">
              {timeline.map((item, idx) => (
                <div key={item.id || idx} className="relative group">
                  <div className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full bg-blue-600 border-2 border-white ring-2 ring-blue-100 group-hover:scale-125 transition duration-150"></div>
                  <div className="space-y-1">
                    <span className="text-2xs font-bold text-slate-400 block tracking-wider uppercase">
                      {item.year}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills Column */}
          <div id="skills" className="md:col-span-5 bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              <h2 className="text-xl font-bold flex items-center text-slate-900 tracking-tight">
                <span className="w-1.5 h-5 bg-blue-600 rounded-full mr-2.5 shrink-0"></span>
                我的技能
              </h2>

              <div className="flex flex-wrap gap-2.5">
                {skills.map((skill) => (
                  <span
                    key={skill.id || skill.name}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-700 shadow-2xs hover:border-blue-300 hover:bg-white hover:text-blue-700 transition"
                  >
                    <Award className="w-3.5 h-3.5 text-blue-600" />
                    <span>{skill.name}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100/60 text-2xs text-blue-900/80 leading-relaxed mt-4">
              持續學習與實作各項跨領域技能，並應用於實際專題與競賽挑戰中。
            </div>
          </div>
        </div>
      </section>

      {/* Footer (Strictly Clean, NO Admin buttons or links) */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>© {new Date().getFullYear()} {profile.name || "吳宥辰"}. ALL RIGHTS RESERVED.</div>
          <div className="font-medium text-slate-500">Designed by {profile.name || "吳宥辰"} · {profile.school || "台南二中"}</div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setSelectedProject(null)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition flex items-center justify-center"
              aria-label="關閉"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info */}
            <div className="space-y-2 pr-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                  {selectedProject.category || "作品"}
                </span>
                <span>•</span>
                <span>{selectedProject.date}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                {selectedProject.title}
              </h2>
              {selectedProject.summary && (
                <p className="text-sm text-slate-600 leading-relaxed font-normal">
                  {selectedProject.summary}
                </p>
              )}
            </div>

            {/* Multiple Images Display */}
            {selectedProject.images && selectedProject.images.length > 0 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3">
                  {selectedProject.images.map((img, idx) => (
                    <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-2xs">
                      <img
                        src={img}
                        alt={`${selectedProject.title} 截圖 ${idx + 1}`}
                        className="w-full h-auto max-h-96 object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Google Drive Video Player */}
            {selectedProject.videoUrl && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  專題示範影片
                </h4>
                {getGoogleDriveEmbedUrl(selectedProject.videoUrl) ? (
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 shadow-md">
                    <iframe
                      src={getGoogleDriveEmbedUrl(selectedProject.videoUrl)!}
                      className="absolute inset-0 w-full h-full border-0"
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                      title="Google Drive Video"
                    ></iframe>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
                    無法辨識 Google Drive 影片網址，請確認分享連結是否正確。
                  </div>
                )}
              </div>
            )}

            {/* Detailed Content Blocks */}
            <div className="space-y-6 pt-4 border-t border-slate-200/70 text-slate-700 text-sm leading-relaxed">
              {selectedProject.content && (
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    完整作品內容
                  </h3>
                  <p className="whitespace-pre-line text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {selectedProject.content}
                  </p>
                </div>
              )}

              {selectedProject.challenge && (
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    製作過程遇到的問題
                  </h3>
                  <p className="whitespace-pre-line text-slate-600 bg-amber-50/40 p-4 rounded-xl border border-amber-100">
                    {selectedProject.challenge}
                  </p>
                </div>
              )}

              {selectedProject.solution && (
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    我是如何解決問題
                  </h3>
                  <p className="whitespace-pre-line text-slate-600 bg-emerald-50/40 p-4 rounded-xl border border-emerald-100">
                    {selectedProject.solution}
                  </p>
                </div>
              )}

              {selectedProject.reflection && (
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    學習心得與反思
                  </h3>
                  <p className="whitespace-pre-line text-slate-600 bg-purple-50/40 p-4 rounded-xl border border-purple-100">
                    {selectedProject.reflection}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
