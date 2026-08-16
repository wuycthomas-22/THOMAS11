import { useState, useEffect, FormEvent } from "react";
import { auth, googleProvider, db } from "../firebase";
import { signInWithPopup, signOut, onAuthStateChanged, User } from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { DEFAULT_PROFILE } from "../data/defaultData";
import { UserProfile, ProjectItem, TimelineItem, SkillItem } from "../types";
import { compressImageToWebP } from "../utils/imageCompressor";
import { getGoogleDriveEmbedUrl } from "../utils/drive";
import {
  UserCheck,
  FolderPlus,
  Clock,
  Award,
  LogOut,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit3,
  Plus,
  Upload,
  Image as ImageIcon,
  Video,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";

const ADMIN_EMAIL = "wuycthomas@gmail.com";

export default function AdminView() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"profile" | "projects" | "timeline" | "skills">("profile");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Profile
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  // Projects
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [projectImagesDraft, setProjectImagesDraft] = useState<{ id: string; url: string; isNew?: boolean }[]>([]);

  // Timeline
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [newTimeline, setNewTimeline] = useState({ year: "", title: "", description: "" });

  // Skills
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [newSkillName, setNewSkillName] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser && currentUser.email === ADMIN_EMAIL) {
        loadAllAdminData();
      }
    });
    return () => unsubscribe();
  }, []);

  const showNotification = (type: "success" | "error", text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleGoogleLogin = async () => {
    try {
      setAuthLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Google login error:", err);
      showNotification("error", "Google 登入失敗：" + (err.message || "請確認網路連線與快顯視窗設定。"));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      showNotification("success", "已成功登出。");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const loadAllAdminData = async () => {
    try {
      // 1. Profile
      const pDoc = await getDoc(doc(db, "siteProfile", "main"));
      if (pDoc.exists()) {
        setProfile({ ...DEFAULT_PROFILE, ...(pDoc.data() as UserProfile) });
      }

      // 2. Projects
      const projSnap = await getDocs(query(collection(db, "projects"), orderBy("order", "asc")));
      const projList = await Promise.all(
        projSnap.docs.map(async (d) => {
          const data = d.data() as ProjectItem;
          let imgs: { id: string; url: string }[] = [];
          try {
            const imgSnap = await getDocs(collection(db, "projects", d.id, "projectImages"));
            imgs = imgSnap.docs.map((i) => ({ id: i.id, url: i.data().url }));
          } catch (e) {
            // subcollection might be empty
          }
          return { id: d.id, ...data, imagesList: imgs, images: imgs.map((i) => i.url) };
        })
      );
      setProjects(projList);

      // 3. Timeline
      const timeSnap = await getDocs(collection(db, "timeline"));
      const timeList = timeSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as TimelineItem[];
      timeList.sort((a, b) => (a.order || 0) - (b.order || 0));
      setTimeline(timeList);

      // 4. Skills
      const skillSnap = await getDocs(collection(db, "skills"));
      setSkills(skillSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as SkillItem[]);
    } catch (err: any) {
      console.error("Load admin data error:", err);
      showNotification("error", "資料載入失敗：" + (err.message || "請檢查權限或連線。"));
    }
  };

  // 儲存基本資料
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, "siteProfile", "main"), profile);
      showNotification("success", "基本資料已成功儲存至 Firestore！");
    } catch (err: any) {
      console.error("Save profile error:", err);
      showNotification("error", "儲存失敗，請稍後再試。");
    } finally {
      setSaving(false);
    }
  };

  // 編輯或新增作品初始化
  const handleStartEditProject = (proj?: ProjectItem) => {
    if (proj) {
      setEditingProject({ ...proj });
      setProjectImagesDraft(proj.imagesList || []);
    } else {
      setEditingProject({
        title: "",
        date: new Date().toISOString().slice(0, 7),
        category: "專案",
        summary: "",
        content: "",
        challenge: "",
        solution: "",
        reflection: "",
        videoUrl: "",
        order: projects.length + 1,
      });
      setProjectImagesDraft([]);
    }
  };

  // 儲存作品
  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    if (!editingProject.title.trim()) {
      showNotification("error", "請填寫作品名稱。");
      return;
    }

    setSaving(true);
    try {
      const projPayload: any = {
        title: editingProject.title.trim(),
        date: editingProject.date || "",
        category: editingProject.category || "專案",
        summary: editingProject.summary || "",
        content: editingProject.content || "",
        challenge: editingProject.challenge || "",
        solution: editingProject.solution || "",
        reflection: editingProject.reflection || "",
        videoUrl: editingProject.videoUrl || "",
        order: Number(editingProject.order) || 1,
      };

      let currentProjId = editingProject.id;

      if (currentProjId) {
        await updateDoc(doc(db, "projects", currentProjId), projPayload);
      } else {
        const newDoc = await addDoc(collection(db, "projects"), projPayload);
        currentProjId = newDoc.id;
      }

      // Handle new subcollection images
      for (const img of projectImagesDraft) {
        if (img.isNew && currentProjId) {
          await addDoc(collection(db, "projects", currentProjId, "projectImages"), {
            url: img.url,
            createdAt: new Date().toISOString(),
          });
        }
      }

      showNotification("success", "作品儲存成功！");
      setEditingProject(null);
      await loadAllAdminData();
    } catch (err: any) {
      console.error("Save project error:", err);
      showNotification("error", "作品儲存失敗：" + (err.message || "請稍後再試。"));
    } finally {
      setSaving(false);
    }
  };

  // 刪除作品
  const handleDeleteProject = async (id?: string) => {
    if (!id) return;
    if (!window.confirm("確定要刪除這個作品嗎？此動作無法復原。")) return;

    try {
      // Delete images in subcollection
      const imgSnap = await getDocs(collection(db, "projects", id, "projectImages"));
      for (const d of imgSnap.docs) {
        await deleteDoc(d.ref);
      }
      await deleteDoc(doc(db, "projects", id));
      showNotification("success", "作品已成功刪除。");
      loadAllAdminData();
    } catch (err) {
      showNotification("error", "刪除失敗，請稍後再試。");
    }
  };

  // 刪除單張作品圖片
  const handleDeleteProjectImage = async (imgId: string, isDraftNew?: boolean) => {
    try {
      if (!isDraftNew && editingProject?.id) {
        await deleteDoc(doc(db, "projects", editingProject.id, "projectImages", imgId));
      }
      setProjectImagesDraft((prev) => prev.filter((item) => item.id !== imgId));
    } catch (err) {
      console.error("Delete image error:", err);
      showNotification("error", "刪除圖片失敗。");
    }
  };

  // 上傳作品圖片
  const handleUploadProjectImage = async (file: File) => {
    if (projectImagesDraft.length >= 3) {
      showNotification("error", "每個作品最多只能上傳 3 張照片。");
      return;
    }

    try {
      const base64 = await compressImageToWebP(file, 1200, 400);
      const newImgItem = {
        id: "temp-" + Date.now(),
        url: base64,
        isNew: true,
      };
      setProjectImagesDraft((prev) => [...prev, newImgItem]);
      showNotification("success", "圖片壓縮完成，儲存作品後將永久保存。");
    } catch (err: any) {
      showNotification("error", err.message || "圖片上傳失敗。");
    }
  };

  // 上傳大頭貼
  const handleUploadAvatar = async (file: File) => {
    try {
      const base64 = await compressImageToWebP(file, 600, 300);
      setProfile((prev) => ({ ...prev, avatarUrl: base64 }));
      showNotification("success", "個人大頭貼已更新（請記得點擊儲存基本資料）。");
    } catch (err: any) {
      showNotification("error", err.message || "個人大頭貼上傳失敗。");
    }
  };

  // 登入載入中
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium">驗證管理員身分中...</p>
        </div>
      </div>
    );
  }

  // 未登入畫面
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-md border border-slate-200/80 text-center space-y-6">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
            <UserCheck className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-slate-900">學習歷程管理後台</h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              請使用指定管理員 Google 帳號登入以編輯個人資料與作品。
            </p>
          </div>

          {notice && (
            <div className={`p-3 rounded-xl text-xs ${notice.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
              {notice.text}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>使用 Google 帳號登入</span>
          </button>

          <div className="pt-2">
            <a href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-blue-600 transition">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回前台網站</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // 權限檢查（非指定管理員）
  if (user.email !== ADMIN_EMAIL) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-md border border-slate-200/80 text-center space-y-6">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-slate-900">此帳號沒有網站管理權限。</h1>
            <p className="text-xs text-slate-500">
              目前登入帳號：<span className="font-mono font-bold text-slate-700">{user.email}</span>
            </p>
            <p className="text-xs text-slate-400">
              僅限管理員 <span className="font-mono text-blue-600">{ADMIN_EMAIL}</span> 存取。
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={handleLogout}
              className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 transition"
            >
              登出並切換帳號
            </button>
            <a
              href="/"
              className="block w-full py-3 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition"
            >
              返回前台首頁
            </a>
          </div>
        </div>
      </div>
    );
  }

  // 管理後台主要畫面
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900 font-sans">
      {/* Admin Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="font-black text-blue-600 text-lg tracking-tight">
              學習歷程管理後台
            </span>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-2xs font-bold uppercase">
              Admin
            </span>
          </div>

          <div className="flex items-center space-x-3 sm:space-x-4">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-blue-600 hover:border-blue-300 transition"
            >
              <span>檢視前台網站</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 text-xs text-slate-500">
              <span>{user.email}</span>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>登出</span>
            </button>
          </div>
        </div>
      </header>

      {/* Global Notification Banner */}
      {notice && (
        <div
          className={`px-6 py-3 text-center text-xs font-semibold border-b flex items-center justify-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
          <button
            onClick={() => setNotice(null)}
            className="ml-3 font-black text-slate-400 hover:text-slate-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Admin Dashboard */}
      <div className="max-w-6xl mx-auto px-6 py-8 w-full grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Sidebar Nav */}
        <div className="md:col-span-3 space-y-2">
          <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
            <button
              onClick={() => {
                setActiveTab("profile");
                setEditingProject(null);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "profile"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>基本資料管理</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("projects");
                setEditingProject(null);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "projects"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FolderPlus className="w-4 h-4" />
              <span>作品管理</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("timeline");
                setEditingProject(null);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "timeline"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>學習歷程 (Timeline)</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("skills");
                setEditingProject(null);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "skills"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Award className="w-4 h-4" />
              <span>技能管理 (Skills)</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 text-2xs text-blue-900 leading-relaxed space-y-1.5">
            <p className="font-bold">提示：</p>
            <p>
              修改內容後請點擊儲存按鈕，資料將直接同步寫入 Firebase Firestore，重新整理後仍然保存。
            </p>
          </div>
        </div>

        {/* Content Panel */}
        <div className="md:col-span-9 space-y-6">
          {/* TAB 1: 基本資料管理 */}
          {activeTab === "profile" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900">基本資料管理</h2>
                <p className="text-xs text-slate-500">
                  設定出現在前台首頁 Hero 與「關於我」區塊的各項基本資訊。
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      姓名 (Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      學校 (School)
                    </label>
                    <input
                      type="text"
                      value={profile.school}
                      onChange={(e) => setProfile({ ...profile, school: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      年級 (Grade)
                    </label>
                    <input
                      type="text"
                      value={profile.grade}
                      onChange={(e) => setProfile({ ...profile, grade: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      興趣 (Interests)
                    </label>
                    <input
                      type="text"
                      placeholder="例如：程式設計、攝影、機器人"
                      value={profile.interests}
                      onChange={(e) => setProfile({ ...profile, interests: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    一句自我介紹 (Bio)
                  </label>
                  <input
                    type="text"
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    學習方向 (Learning Direction)
                  </label>
                  <input
                    type="text"
                    placeholder="例如：探索 AI 應用與嵌入式系統開發"
                    value={profile.learningDirection}
                    onChange={(e) => setProfile({ ...profile, learningDirection: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      目前正在學習的內容
                    </label>
                    <textarea
                      rows={3}
                      value={profile.currentLearning}
                      onChange={(e) => setProfile({ ...profile, currentLearning: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      未來想挑戰的事情
                    </label>
                    <textarea
                      rows={3}
                      value={profile.futureGoals}
                      onChange={(e) => setProfile({ ...profile, futureGoals: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>

                {/* 個人大頭貼上傳 */}
                <div className="pt-2 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    個人大頭貼 (最多 1 張，瀏覽器端自動壓縮轉 WebP)
                  </label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shadow-2xs shrink-0">
                      {profile.avatarUrl ? (
                        <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs text-slate-400 font-bold">無照片</span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <input
                        type="file"
                        accept="image/*"
                        id="avatar-upload"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadAvatar(file);
                        }}
                      />
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="avatar-upload"
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-2xs transition inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>選擇大頭貼圖片</span>
                        </label>
                        {profile.avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setProfile({ ...profile, avatarUrl: "" })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                          >
                            移除照片
                          </button>
                        )}
                      </div>
                      <p className="text-2xs text-slate-400">
                        自動限制最大寬度 1200px 並轉為 WebP 格式，控制於 400KB 以內。
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200/80">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                  >
                    {saving ? "儲存中..." : "儲存基本資料"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: 作品管理 */}
          {activeTab === "projects" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
              {editingProject === null ? (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">作品管理</h2>
                      <p className="text-xs text-slate-500">
                        管理出現在「我的作品」區塊的專案卡片與詳細紀錄。
                      </p>
                    </div>
                    <button
                      onClick={() => handleStartEditProject()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white text-xs font-semibold shadow-xs transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>新增作品</span>
                    </button>
                  </div>

                  {projects.length === 0 ? (
                    <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
                      <FolderPlus className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500 font-medium">目前尚無作品，點擊右上角新增第一個作品。</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {projects.map((proj) => (
                        <div
                          key={proj.id || proj.title}
                          className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-200 transition"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {proj.images && proj.images.length > 0 ? (
                                <img src={proj.images[0]} alt={proj.title} className="w-full h-full object-cover" />
                              ) : (
                                <ImageIcon className="w-6 h-6 text-slate-300" />
                              )}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-2xs font-bold">
                                  {proj.category || "作品"}
                                </span>
                                <span className="text-2xs text-slate-400 font-mono">
                                  順序: {proj.order} | {proj.date}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-900">{proj.title}</h3>
                              <p className="text-xs text-slate-500 line-clamp-1">{proj.summary}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <button
                              onClick={() => handleStartEditProject(proj)}
                              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition inline-flex items-center gap-1 shadow-2xs"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>修改</span>
                            </button>
                            <button
                              onClick={() => handleDeleteProject(proj.id)}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>刪除</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Edit / Add Project Form */
                <form onSubmit={handleSaveProject} className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">
                        {editingProject.id ? "修改作品" : "新增作品"}
                      </h2>
                      <p className="text-xs text-slate-500">填寫作品資訊與反思心得</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                    >
                      取消返回
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        作品名稱 (title) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="例如：我的第一個 AI 專題"
                        value={editingProject.title}
                        onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        顯示順序 (order)
                      </label>
                      <input
                        type="number"
                        value={editingProject.order}
                        onChange={(e) => setEditingProject({ ...editingProject, order: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        完成日期 (date)
                      </label>
                      <input
                        type="text"
                        placeholder="例如：2026-03"
                        value={editingProject.date}
                        onChange={(e) => setEditingProject({ ...editingProject, date: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        作品分類 (category)
                      </label>
                      <input
                        type="text"
                        placeholder="例如：AI 應用、機器人、網頁開發"
                        value={editingProject.category}
                        onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      簡短介紹 (summary)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="簡要描述作品核心特色（出現在作品卡片前台）"
                      value={editingProject.summary}
                      onChange={(e) => setEditingProject({ ...editingProject, summary: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      完整作品內容 (content)
                    </label>
                    <textarea
                      rows={4}
                      placeholder="詳述作品設計理念、架構與功能實現細節"
                      value={editingProject.content}
                      onChange={(e) => setEditingProject({ ...editingProject, content: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        製作過程遇到的問題 (challenge)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="例如：硬體轉速誤差或模型延遲"
                        value={editingProject.challenge}
                        onChange={(e) => setEditingProject({ ...editingProject, challenge: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        我是如何解決問題 (solution)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="例如：精簡神經網路層數與調整解析度"
                        value={editingProject.solution}
                        onChange={(e) => setEditingProject({ ...editingProject, solution: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        學習心得與反思 (reflection)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="例如：提升了跨領域整合與除錯能力"
                        value={editingProject.reflection}
                        onChange={(e) => setEditingProject({ ...editingProject, reflection: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  {/* Google Drive Video URL */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Google Drive 影片網址 (videoUrl)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Video className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          placeholder="例如：https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
                          value={editingProject.videoUrl}
                          onChange={(e) => setEditingProject({ ...editingProject, videoUrl: e.target.value })}
                          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                        />
                      </div>
                    </div>
                    {editingProject.videoUrl && (
                      <div className="text-2xs">
                        {getGoogleDriveEmbedUrl(editingProject.videoUrl) ? (
                          <span className="text-emerald-600 font-semibold">✓ 已成功解析 Google Drive 影片 ID</span>
                        ) : (
                          <span className="text-amber-600">無法辨識 Google Drive 影片網址，請確認分享連結是否正確。</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 作品圖片上傳區 (最多 3 張, 獨立存放在 projectImages) */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700">
                        作品照片 (最多 3 張，獨立存於 projectImages 子集合)
                      </label>
                      <span className="text-2xs text-slate-400">
                        已選 {projectImagesDraft.length} / 3 張
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 items-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      {projectImagesDraft.map((img, idx) => (
                        <div key={img.id || idx} className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shadow-2xs group">
                          <img src={img.url} alt="preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleDeleteProjectImage(img.id, img.isNew)}
                            className="absolute top-1 right-1 bg-rose-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center shadow-xs opacity-90 hover:opacity-100 transition"
                            title="刪除照片"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      {projectImagesDraft.length < 3 && (
                        <div>
                          <input
                            type="file"
                            accept="image/*"
                            id="project-image-upload"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadProjectImage(file);
                              e.target.value = "";
                            }}
                          />
                          <label
                            htmlFor="project-image-upload"
                            className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-white flex flex-col items-center justify-center gap-1.5 cursor-pointer text-slate-400 hover:text-blue-600 transition"
                          >
                            <Upload className="w-5 h-5" />
                            <span className="text-2xs font-semibold">+ 新增圖片</span>
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                    >
                      {saving ? "儲存中..." : "儲存作品"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-semibold text-xs sm:text-sm hover:bg-slate-200 transition"
                    >
                      取消
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: 學習歷程 (Timeline) */}
          {activeTab === "timeline" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900">學習歷程 (Timeline) 管理</h2>
                <p className="text-xs text-slate-500">
                  記錄個人學習的重要里程碑與時間節點。
                </p>
              </div>

              {/* 新增 Timeline 表單 */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  新增學習歷程事件
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-2xs font-bold text-slate-600 mb-1">年份 (Year)</label>
                    <input
                      type="text"
                      placeholder="例如：2026 或 未來"
                      value={newTimeline.year}
                      onChange={(e) => setNewTimeline({ ...newTimeline, year: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-2xs font-bold text-slate-600 mb-1">事件標題 (Title)</label>
                    <input
                      type="text"
                      placeholder="例如：第一次學習程式設計"
                      value={newTimeline.title}
                      onChange={(e) => setNewTimeline({ ...newTimeline, title: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-2xs font-bold text-slate-600 mb-1">事件簡述 (Description)</label>
                  <textarea
                    rows={2}
                    placeholder="簡要描述該事件的學習收穫或挑戰"
                    value={newTimeline.description}
                    onChange={(e) => setNewTimeline({ ...newTimeline, description: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-600"
                  />
                </div>

                <button
                  onClick={async () => {
                    if (!newTimeline.year || !newTimeline.title) {
                      showNotification("error", "請填寫年份與事件標題。");
                      return;
                    }
                    try {
                      await addDoc(collection(db, "timeline"), {
                        year: newTimeline.year.trim(),
                        title: newTimeline.title.trim(),
                        description: newTimeline.description.trim(),
                        order: timeline.length + 1,
                      });
                      setNewTimeline({ year: "", title: "", description: "" });
                      showNotification("success", "已成功新增學習歷程事件！");
                      loadAllAdminData();
                    } catch (err) {
                      showNotification("error", "新增失敗，請稍後再試。");
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
                >
                  新增事件
                </button>
              </div>

              {/* 事件列表 */}
              <div className="space-y-3">
                {timeline.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-2xs font-bold">
                        {item.year}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.description}</p>
                    </div>

                    <button
                      onClick={async () => {
                        if (!window.confirm(`確定要刪除「${item.title}」嗎？`)) return;
                        try {
                          await deleteDoc(doc(db, "timeline", item.id));
                          showNotification("success", "學習事件已刪除。");
                          loadAllAdminData();
                        } catch (err) {
                          showNotification("error", "刪除失敗。");
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition shrink-0"
                    >
                      刪除
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: 技能管理 (Skills) */}
          {activeTab === "skills" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900">技能管理 (Skills)</h2>
                <p className="text-xs text-slate-500">
                  以清新標籤方式呈現你所掌握的技能與工具（無百分比條）。
                </p>
              </div>

              {/* 新增技能 */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="輸入新技能名稱 (例如：AI、Arduino、Python)"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key === "Enter" && newSkillName.trim()) {
                      e.preventDefault();
                      try {
                        await addDoc(collection(db, "skills"), { name: newSkillName.trim() });
                        setNewSkillName("");
                        showNotification("success", "已成功新增技能！");
                        loadAllAdminData();
                      } catch (err) {
                        showNotification("error", "新增技能失敗。");
                      }
                    }
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-blue-600"
                />
                <button
                  onClick={async () => {
                    if (!newSkillName.trim()) return;
                    try {
                      await addDoc(collection(db, "skills"), { name: newSkillName.trim() });
                      setNewSkillName("");
                      showNotification("success", "已成功新增技能！");
                      loadAllAdminData();
                    } catch (err) {
                      showNotification("error", "新增技能失敗。");
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
                >
                  新增技能
                </button>
              </div>

              {/* 技能標籤展示 */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                {skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs group"
                  >
                    <span>{skill.name}</span>
                    <button
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, "skills", skill.id));
                          loadAllAdminData();
                        } catch (err) {
                          showNotification("error", "刪除失敗。");
                        }
                      }}
                      className="text-slate-400 hover:text-rose-600 transition font-bold"
                      title="刪除技能"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
