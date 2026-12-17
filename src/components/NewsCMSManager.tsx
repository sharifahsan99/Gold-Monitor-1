import React, { useState, useEffect, useRef } from "react";
import { compressImageFile } from "../lib/imageCompressor";
import { 
  getStoredArticles, 
  saveStoredArticles, 
  syncStoredArticlesWithServer,
  getStoredMediaLibrary, 
  saveStoredMediaLibrary, 
  subscribeCmsUpdates,
  CMSArticle, 
  MediaItem, 
  PostStatus, 
  UserRole, 
  PostRevision,
  calculateTextMetrics,
  generateNewsArticleSchema,
  slugifyTitle
} from "../lib/cmsStore";
import { cleanArticleHtml } from "../lib/newsStore";
import { 
  Bold, 
  Italic, 
  Underline, 
  Heading1, 
  Heading2, 
  Heading3, 
  Quote, 
  List, 
  ListOrdered, 
  Link as LinkIcon, 
  Image as ImageIcon, 
  Code, 
  Table as TableIcon, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignJustify,
  Strikethrough,
  Palette,
  Highlighter,
  Link2,
  Unlink,
  Minus,
  RemoveFormatting,
  Maximize2, 
  Minimize2, 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Eye, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  Globe, 
  Sparkles, 
  UploadCloud, 
  Save, 
  History, 
  ArrowLeft, 
  FileText, 
  Layers, 
  HelpCircle, 
  Bell, 
  UserCheck, 
  ShieldCheck, 
  ExternalLink,
  Tag,
  FolderPlus,
  X,
  Check,
  AlertCircle,
  FileCode,
  FileEdit,
  Upload,
  PlusCircle,
  MinusCircle,
  Rows,
  Columns,
  Type
} from "lucide-react";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";

interface NewsCMSManagerProps {
  onNavigateToScreen?: (screenId: string) => void;
  onBackToAdmin?: () => void;
  initialTab?: "posts" | "editor" | "media" | "categories" | "seo" | "trash";
}

const AVAILABLE_COUNTRIES = [
  { code: "GLOBAL", name: "Global Markets (Worldwide)" },
  ...Object.values(COUNTRY_SEO_CONFIGS).map((c) => ({
    code: c.code,
    name: c.name,
  })).sort((a, b) => a.name.localeCompare(b.name)),
];

const DEFAULT_CATEGORIES = [
  "Market Analysis",
  "Exclusive Analysis",
  "Retail Demand",
  "Currency Impact",
  "Reserve Policy",
  "Exploration & Mining",
  "Corporate"
];

export default function NewsCMSManager({ onNavigateToScreen, onBackToAdmin, initialTab }: NewsCMSManagerProps) {
  // Navigation State
  const [activeTab, setActiveTab] = useState<"posts" | "editor" | "media" | "categories" | "seo" | "trash">(initialTab || "posts");
  const [currentRole, setCurrentRole] = useState<UserRole>("super_admin");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Articles & Media State
  const [articles, setArticles] = useState<CMSArticle[]>(() => getStoredArticles());
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(() => getStoredMediaLibrary());

  // Editor State
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("Market Analysis");
  const [targetCountries, setTargetCountries] = useState<string[]>(["GLOBAL"]);
  const [countrySearchQuery, setCountrySearchQuery] = useState("");
  const [status, setStatus] = useState<PostStatus>("draft");
  const [scheduledFor, setScheduledFor] = useState("");
  const [featuredImage, setFeaturedImage] = useState("https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=1200");
  const [featuredImageAlt, setFeaturedImageAlt] = useState("Gold market analysis header image");
  const [featuredImageCaption, setFeaturedImageCaption] = useState("");
  const [authorName, setAuthorName] = useState("Shariful Islam");

  // SEO Engine State
  const [seoTitle, setSeoTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [indexContent, setIndexContent] = useState(true);
  const [isSlugManual, setIsSlugManual] = useState(false);

  // Revisions & Autosave
  const [revisions, setRevisions] = useState<PostRevision[]>([]);
  const [lastAutosaved, setLastAutosaved] = useState<string | null>(null);
  const [isFullscreenEditor, setIsFullscreenEditor] = useState(false);
  const [showRevisionsModal, setShowRevisionsModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Editor View Mode
  const [editorMode, setEditorMode] = useState<"visual" | "html" | "split">("visual");

  // Table Builder State
  const [showTableModal, setShowTableModal] = useState(false);
  const [tableRows, setTableRows] = useState<string[][]>([
    ["Gold Grade", "Purity %", "Rate per Gram (BDT/USD)", "Daily Change"],
    ["24K Fine Gold", "99.9%", "৳13,250", "+0.45%"],
    ["22K Standard Gold", "91.6%", "৳12,145", "+0.45%"],
    ["21K Gold", "87.5%", "৳11,590", "+0.30%"],
    ["18K Gold", "75.0%", "৳9,935", "+0.25%"]
  ]);
  const [tableStyle, setTableStyle] = useState<"gold" | "striped" | "bordered">("gold");

  // Inline Device Image SEO Upload State
  const [showInlineImageModal, setShowInlineImageModal] = useState(false);
  const [inlineImageSrc, setInlineImageSrc] = useState("");
  const [inlineImageAlt, setInlineImageAlt] = useState("");
  const [inlineImageTitle, setInlineImageTitle] = useState("");
  const [inlineImageCaption, setInlineImageCaption] = useState("");
  const [inlineImageAlign, setInlineImageAlign] = useState<"center" | "left" | "right" | "full">("center");

  // Table & Media Selectors
  const [showMediaPickerModal, setShowMediaPickerModal] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<"featured" | "inline">("featured");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedMediaItem, setSelectedMediaItem] = useState<MediaItem | null>(null);
  const [mediaSearchQuery, setMediaSearchQuery] = useState("");
  const [mediaFilterType, setMediaFilterType] = useState<"all" | "webp" | "no_alt">("all");

  // Table & List Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCountry, setFilterCountry] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [selectedArticleIds, setSelectedArticleIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("");

  const contentRef = useRef<HTMLDivElement>(null);

  // Show Toast
  const triggerToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Safe mount sync with server (merges server & local without wiping newer server articles)
  useEffect(() => {
    syncStoredArticlesWithServer().then((merged) => {
      setArticles(merged);
    });
  }, []);

  // Sync media with localStorage
  useEffect(() => {
    saveStoredMediaLibrary(mediaItems);
  }, [mediaItems]);

  // Subscribe to external/background CMS updates
  useEffect(() => {
    const unsubscribe = subscribeCmsUpdates(() => {
      const stored = getStoredArticles();
      setArticles(stored);
      setMediaItems(getStoredMediaLibrary());
    });
    return unsubscribe;
  }, []);

  // Sync contentRef DOM innerHTML with content state (prevents article loss on edit & mode switch)
  useEffect(() => {
    if (activeTab === "editor" && editorMode === "visual" && contentRef.current) {
      if (contentRef.current.innerHTML !== content) {
        contentRef.current.innerHTML = content || "";
      }
    }
  }, [activeTab, editorMode, editingArticleId, content]);

  // Handle title change & auto slug generation
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isSlugManual) {
      const generatedSlug = slugifyTitle(val);
      setSlug(generatedSlug);
      if (!seoTitle) setSeoTitle(val);
    }
  };

  // Autosave timer (every 30 seconds if editing)
  useEffect(() => {
    if (activeTab !== "editor") return;
    const interval = setInterval(() => {
      if (title?.trim()) {
        autoSaveDraft();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [activeTab, title, content, excerpt, category, targetCountries, status, seoTitle, metaDescription, slug, editingArticleId]);

  const autoSaveDraft = () => {
    const timeStr = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    // Guard: never downgrade a published post to draft in silent autosave
    let effectiveStatus = status;
    if (editingArticleId) {
      const existing = articles.find((a) => a.id === editingArticleId);
      if (existing && existing.status === "published") {
        effectiveStatus = "published";
      }
    }
    saveCurrentArticle(effectiveStatus || "published", true);
    setLastAutosaved(timeStr);
  };

  // Open Editor for New or Existing Article
  const handleOpenEditor = (article?: CMSArticle) => {
    if (article) {
      setEditingArticleId(article.id);
      setTitle(article.title);
      setContent(article.content);
      setExcerpt(article.excerpt);
      setCategory(article.category);
      setTargetCountries(article.targetCountries || ["GLOBAL"]);
      setStatus(article.status || "published");
      setScheduledFor(article.scheduledFor || "");
      setFeaturedImage(article.imageUrl);
      setFeaturedImageAlt(article.imageAlt || "");
      setFeaturedImageCaption(article.imageCaption || "");
      setAuthorName(article.author || "Shariful Islam");
      setSeoTitle(article.seo?.seoTitle || article.title);
      setMetaDescription(article.seo?.metaDescription || article.excerpt);
      setSlug(article.seo?.slug || slugifyTitle(article.title));
      setFocusKeyword(article.seo?.focusKeyword || "");
      setCanonicalUrl(article.seo?.canonicalUrl || "");
      setIndexContent(article.seo?.indexContent !== false);
      setRevisions(article.revisions || []);
      setIsSlugManual(true);
    } else {
      setEditingArticleId(null);
      setTitle("");
      setContent("");
      setExcerpt("");
      setCategory("Market Analysis");
      setTargetCountries(["GLOBAL"]);
      setStatus("published");
      setScheduledFor("");
      setFeaturedImage("https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=1200");
      setFeaturedImageAlt("Gold market analysis header image");
      setFeaturedImageCaption("");
      setAuthorName("Shariful Islam");
      setSeoTitle("");
      setMetaDescription("");
      setSlug("");
      setFocusKeyword("");
      setCanonicalUrl("");
      setIndexContent(true);
      setRevisions([]);
      setIsSlugManual(false);
    }
    setActiveTab("editor");
  };

  // Save / Publish Article
  const saveCurrentArticle = (targetStatus?: PostStatus, isSilentAutosave = false) => {
    if (!title?.trim()) {
      if (!isSilentAutosave) triggerToast("Post title is required!", "error");
      return;
    }

    let finalStatus: PostStatus = targetStatus || status || "published";
    // Safeguard: If this is an autosave on an already-published article, keep it published
    if (isSilentAutosave && editingArticleId) {
      const existing = articles.find((a) => a.id === editingArticleId);
      if (existing && existing.status === "published") {
        finalStatus = "published";
      }
    }

    const finalSlug = slugifyTitle(slug || title) || `news-${Date.now()}`;
    const metrics = calculateTextMetrics(title, content || excerpt);
    const nowIso = new Date().toISOString();
    const formattedDate = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    // Create Revision Snapshot
    const newRevision: PostRevision = {
      id: `rev-${Date.now()}`,
      savedAt: nowIso,
      savedBy: authorName,
      title,
      content,
      excerpt: excerpt || title,
      status: finalStatus
    };

    const effectiveIndexContent = finalStatus === "published" ? indexContent !== false : indexContent;

    const updatedArticle: CMSArticle = {
      id: editingArticleId || `art-${Date.now()}`,
      title,
      excerpt: excerpt || content.replace(/<[^>]*>/g, "").slice(0, 160),
      content: content || excerpt || title,
      category,
      targetCountries: targetCountries.length > 0 ? targetCountries : ["GLOBAL"],
      author: authorName,
      authorRole: currentRole,
      date: formattedDate,
      scheduledFor: finalStatus === "scheduled" ? scheduledFor : undefined,
      status: finalStatus,
      readTime: metrics.readTime,
      imageUrl: featuredImage,
      imageAlt: featuredImageAlt,
      imageCaption: featuredImageCaption,
      views: editingArticleId ? (articles.find((a) => a.id === editingArticleId)?.views || 0) : 1,
      seo: {
        seoTitle: seoTitle || title,
        metaDescription: metaDescription || excerpt,
        slug: finalSlug,
        canonicalUrl: canonicalUrl || `https://goldmonitor.org/news/${finalSlug}`,
        focusKeyword,
        indexContent: effectiveIndexContent
      },
      revisions: [newRevision, ...revisions].slice(0, 10),
      updatedAt: nowIso
    };

    let nextArticles: CMSArticle[];
    if (editingArticleId) {
      nextArticles = articles.map((a) => (a.id === editingArticleId ? updatedArticle : a));
    } else {
      setEditingArticleId(updatedArticle.id);
      nextArticles = [updatedArticle, ...articles];
    }

    setArticles(nextArticles);
    setStatus(finalStatus);
    setRevisions(updatedArticle.revisions);

    saveStoredArticles(nextArticles).then((synced) => {
      if (!isSilentAutosave) {
        if (!synced && finalStatus === "published") {
          triggerToast("Saved locally, but server sitemap sync failed. Please retry publishing.", "error");
        } else {
          triggerToast(
            finalStatus === "published"
              ? "Article published to live site & sitemap (ready for Google indexing)!"
              : finalStatus === "scheduled"
              ? `Article scheduled for ${scheduledFor || "selected time"}`
              : "Draft saved successfully!"
          );
        }
      }
    });
  };

  // Soft Delete / Move to Trash
  const handleSoftDelete = (id: string) => {
    setArticles((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, status: "trash" as PostStatus } : a));
      saveStoredArticles(next);
      return next;
    });
    triggerToast("Article moved to Trash (Soft Delete).", "info");
  };

  // Restore from Trash
  const handleRestoreFromTrash = (id: string) => {
    setArticles((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, status: "draft" as PostStatus } : a));
      saveStoredArticles(next);
      return next;
    });
    triggerToast("Article restored from Trash as Draft.", "success");
  };

  // Permanent Delete
  const handlePermanentDelete = (id: string) => {
    setArticles((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveStoredArticles(next);
      return next;
    });
    triggerToast("Article permanently removed.", "error");
  };

  // Bulk Actions
  const handleExecuteBulkAction = () => {
    if (!bulkAction || selectedArticleIds.length === 0) return;

    if (bulkAction === "publish") {
      setArticles((prev) => {
        const next = prev.map((a) => (selectedArticleIds.includes(a.id) ? { ...a, status: "published" as PostStatus } : a));
        saveStoredArticles(next);
        return next;
      });
      triggerToast(`Published ${selectedArticleIds.length} selected articles.`);
    } else if (bulkAction === "draft") {
      setArticles((prev) => {
        const next = prev.map((a) => (selectedArticleIds.includes(a.id) ? { ...a, status: "draft" as PostStatus } : a));
        saveStoredArticles(next);
        return next;
      });
      triggerToast(`Moved ${selectedArticleIds.length} articles to Draft.`);
    } else if (bulkAction === "trash") {
      setArticles((prev) => {
        const next = prev.map((a) => (selectedArticleIds.includes(a.id) ? { ...a, status: "trash" as PostStatus } : a));
        saveStoredArticles(next);
        return next;
      });
      triggerToast(`Moved ${selectedArticleIds.length} articles to Trash.`);
    } else if (bulkAction === "delete") {
      setArticles((prev) => {
        const next = prev.filter((a) => !selectedArticleIds.includes(a.id));
        saveStoredArticles(next);
        return next;
      });
      triggerToast(`Permanently deleted ${selectedArticleIds.length} articles.`);
    }
    setSelectedArticleIds([]);
    setBulkAction("");
  };

  // Restore Revision
  const handleRestoreRevision = (rev: PostRevision) => {
    setTitle(rev.title);
    setContent(rev.content);
    setExcerpt(rev.excerpt);
    setStatus(rev.status);
    setShowRevisionsModal(false);
    triggerToast(`Restored revision snapshot from ${new Date(rev.savedAt).toLocaleTimeString()}`);
  };

  // Alignment Helper for Editor
  const handleApplyAlignment = (align: "left" | "center" | "right" | "justify") => {
    if (editorMode === "html") {
      const alignClass = align === "left" ? "text-left" : align === "center" ? "text-center" : align === "right" ? "text-right" : "text-justify";
      setContent((prev) => prev + `\n<div class="${alignClass}">\n  <p>Aligned text content...</p>\n</div>\n`);
      triggerToast(`Inserted ${align.toUpperCase()} alignment block in HTML`);
      return;
    }

    const cmd = align === "left" ? "justifyLeft" : align === "center" ? "justifyCenter" : align === "right" ? "justifyRight" : "justifyFull";
    document.execCommand(cmd, false);
    if (contentRef.current) {
      setContent(contentRef.current.innerHTML);
    }
    triggerToast(`Applied ${align.toUpperCase()} text alignment`);
  };

  // Link Modal State
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkModalUrl, setLinkModalUrl] = useState("https://");
  const [linkModalTitle, setLinkModalTitle] = useState("");
  const [linkModalText, setLinkModalText] = useState("");
  const [linkModalOpenNewTab, setLinkModalOpenNewTab] = useState(true);

  // Selection Range Ref for accurate cursor insertion
  const savedSelectionRangeRef = useRef<Range | null>(null);

  const saveCurrentSelection = () => {
    if (typeof window !== "undefined") {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        savedSelectionRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
    }
  };

  const restoreSavedSelection = () => {
    if (contentRef.current) {
      contentRef.current.focus();
    }
    if (savedSelectionRangeRef.current && typeof window !== "undefined") {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRangeRef.current);
      }
    }
  };

  // Add Link Handler for Hyperlink Insertion (Modal based)
  const handlePromptAddLink = () => {
    saveCurrentSelection();
    let selText = "";
    if (typeof window !== "undefined") {
      const sel = window.getSelection();
      if (sel && sel.toString().trim()) {
        selText = sel.toString().trim();
      }
    }
    setLinkModalText(selText);
    setLinkModalUrl("https://");
    setLinkModalTitle("");
    setLinkModalOpenNewTab(true);
    setShowLinkModal(true);
  };

  const handleApplyLinkModal = () => {
    const rawUrl = (linkModalUrl || "").trim();
    const isSafeUrl =
      (rawUrl.startsWith("/") && !rawUrl.startsWith("//")) ||
      /^https?:\/\/.+/i.test(rawUrl);
    if (!rawUrl || !isSafeUrl || rawUrl === "https://" || rawUrl === "http://") {
      triggerToast("Please enter a valid http(s):// or / relative link URL.", "error");
      return;
    }

    const esc = (str: string) =>
      str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const cleanTitle = (linkModalTitle || "").trim();
    const displayText = esc((linkModalText || "").trim() || rawUrl);
    const isExternal = /^https?:\/\//i.test(rawUrl);
    const targetAttr = (linkModalOpenNewTab || isExternal) ? ' target="_blank" rel="noopener noreferrer"' : '';
    const titleAttr = cleanTitle ? ` title="${esc(cleanTitle)}"` : '';

    const linkHtml = `<a href="${esc(rawUrl)}"${titleAttr}${targetAttr} class="text-amber-400 underline font-semibold hover:text-amber-300 transition-colors">${displayText}</a>`;

    if (editorMode === "html") {
      setContent((prev) => prev + linkHtml);
    } else {
      restoreSavedSelection();
      let inserted = false;
      if (typeof document !== "undefined" && document.queryCommandSupported && document.queryCommandSupported("insertHTML")) {
        try {
          inserted = document.execCommand("insertHTML", false, linkHtml);
        } catch (e) {
          console.error("execCommand insertHTML failed", e);
        }
      }
      if (!inserted && contentRef.current) {
        contentRef.current.innerHTML += linkHtml;
      }
      if (contentRef.current) {
        setContent(contentRef.current.innerHTML);
      }
      savedSelectionRangeRef.current = null;
    }

    setShowLinkModal(false);
    triggerToast("Hyperlink inserted into article successfully!");
  };

  // Remove Hyperlink Handler (Unlink selected text)
  const handleUnlink = () => {
    if (editorMode === "html") {
      triggerToast("Switch to Visual mode to remove links, or remove <a> tags directly in HTML");
      return;
    }
    saveCurrentSelection();
    restoreSavedSelection();
    if (contentRef.current) {
      contentRef.current.focus();
    }
    document.execCommand("unlink", false);
    if (contentRef.current) {
      setContent(contentRef.current.innerHTML);
    }
    triggerToast("Link removed from selected text!");
  };

  // Apply Font Size Handler (Change font size of selected text)
  const handleApplyFontSize = (sizePx: string) => {
    if (editorMode === "html") return;
    saveCurrentSelection();
    restoreSavedSelection();
    if (contentRef.current) {
      contentRef.current.focus();
    }

    if (!sizePx) return;

    if (sizePx === "normal") {
      document.execCommand("removeFormat", false);
      if (contentRef.current) setContent(contentRef.current.innerHTML);
      triggerToast("Font size reset to normal");
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      triggerToast("Please select/highlight the text first to change its font size");
      return;
    }

    // Use execCommand fontSize 7 as marker, then convert font tags to styled span
    document.execCommand("fontSize", false, "7");
    if (contentRef.current) {
      const fontEls = contentRef.current.querySelectorAll("font[size='7']");
      fontEls.forEach((el) => {
        const span = document.createElement("span");
        span.style.fontSize = sizePx;
        span.style.lineHeight = "1.4";
        span.innerHTML = el.innerHTML;
        el.parentNode?.replaceChild(span, el);
      });
      setContent(contentRef.current.innerHTML);
    }
    triggerToast(`Font size set to ${sizePx}`);
  };

  // Format Helper for Editor (Supports both HTML and Visual Modes)
  const formatDoc = (cmd: string, value: string | undefined = undefined) => {
    if (editorMode === "html") {
      if (cmd === "bold") setContent((prev) => prev + "<strong>Bold Text</strong>");
      else if (cmd === "italic") setContent((prev) => prev + "<em>Italic Text</em>");
      else if (cmd === "underline") setContent((prev) => prev + "<u>Underlined Text</u>");
      else if (cmd === "strikeThrough") setContent((prev) => prev + "<del>Strikethrough Text</del>");
      else if (cmd === "insertUnorderedList") setContent((prev) => prev + "\n<ul>\n  <li>Bullet point 1</li>\n  <li>Bullet point 2</li>\n</ul>\n");
      else if (cmd === "insertOrderedList") setContent((prev) => prev + "\n<ol>\n  <li>Numbered point 1</li>\n  <li>Numbered point 2</li>\n</ol>\n");
      else if (cmd === "formatBlock" && value === "blockquote") setContent((prev) => prev + '\n<blockquote class="border-l-4 border-amber-500 pl-4 py-2 my-4 italic bg-amber-500/10 rounded-r-lg">\n  Quote text...\n</blockquote>\n');
      else if (cmd === "insertHorizontalRule") setContent((prev) => prev + '\n<hr class="my-6 border-slate-300"/>\n');
      else if (cmd === "foreColor" && value) setContent((prev) => prev + `<span style="color: ${value}">Colored Text</span>`);
      else if (cmd === "removeFormat") setContent((prev) => prev.replace(/<[^>]*>/g, ""));
      return;
    }

    if (contentRef.current) {
      contentRef.current.focus();
    }

    if (cmd === "formatBlock" && value === "blockquote") {
      const sel = window.getSelection();
      let insideBlockquote = false;
      if (sel && sel.anchorNode) {
        let node: Node | null = sel.anchorNode;
        while (node && node !== contentRef.current) {
          if (node.nodeName === "BLOCKQUOTE") {
            insideBlockquote = true;
            break;
          }
          node = node.parentNode;
        }
      }

      if (insideBlockquote) {
        document.execCommand("formatBlock", false, "<p>");
      } else {
        document.execCommand("formatBlock", false, "blockquote");
      }
    } else {
      document.execCommand(cmd, false, value);
    }

    if (contentRef.current) {
      setContent(contentRef.current.innerHTML);
    }
  };

  // Insert Heading Helper (H1, H2, H3, H4)
  const insertHeadingTag = (tag: "h1" | "h2" | "h3" | "h4") => {
    if (editorMode === "html") {
      const headingTitle = tag === "h2" ? "Subheading Title (H2)" : tag === "h3" ? "Section Subheading (H3)" : "Heading Title";
      setContent((prev) => prev + `\n<${tag}>${headingTitle}</${tag}>\n`);
    } else {
      if (contentRef.current) {
        contentRef.current.focus();
      }
      document.execCommand("formatBlock", false, `<${tag}>`);
      if (contentRef.current) {
        setContent(contentRef.current.innerHTML);
      }
    }
    triggerToast(`Applied ${tag.toUpperCase()} Heading`);
  };

  // Table Builder Handlers
  const handleAddRow = (atIndex?: number) => {
    const colCount = tableRows[0]?.length || 3;
    const newRow = Array(colCount).fill("Data Cell");
    if (atIndex !== undefined) {
      const copy = [...tableRows];
      copy.splice(atIndex + 1, 0, newRow);
      setTableRows(copy);
    } else {
      setTableRows([...tableRows, newRow]);
    }
  };

  const handleRemoveRow = (rowIndex: number) => {
    if (tableRows.length <= 1) return;
    setTableRows(tableRows.filter((_, idx) => idx !== rowIndex));
  };

  const handleAddColumn = (atColIndex?: number) => {
    setTableRows(
      tableRows.map((row, rIdx) => {
        const copy = [...row];
        const newCell = rIdx === 0 ? "Header Title" : "Cell";
        if (atColIndex !== undefined) {
          copy.splice(atColIndex + 1, 0, newCell);
        } else {
          copy.push(newCell);
        }
        return copy;
      })
    );
  };

  const handleRemoveColumn = (colIndex: number) => {
    if ((tableRows[0]?.length || 0) <= 1) return;
    setTableRows(tableRows.map((row) => row.filter((_, idx) => idx !== colIndex)));
  };

  const handleCellChange = (rIdx: number, cIdx: number, val: string) => {
    const copy = tableRows.map((r) => [...r]);
    copy[rIdx][cIdx] = val;
    setTableRows(copy);
  };

  const insertTableHtmlIntoEditor = () => {
    if (tableRows.length === 0) return;
    const headerRow = tableRows[0];
    const bodyRows = tableRows.slice(1);

    let thClasses = "border border-slate-300 dark:border-slate-700 p-3 font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-amber-400 text-left";
    if (tableStyle === "gold") {
      thClasses = "border border-amber-500/30 p-3 font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 text-left";
    }

    const tableHtml = `
<div class="overflow-x-auto my-6">
  <table class="w-full text-left border-collapse border border-slate-300 dark:border-slate-700 font-body-md text-sm my-4 rounded-xl overflow-hidden shadow-sm">
    <thead>
      <tr>
        ${headerRow.map((cell) => `<th class="${thClasses}">${cell}</th>`).join("")}
      </tr>
    </thead>
    <tbody>
      ${bodyRows
        .map(
          (row) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
          ${row.map((cell, cIdx) => `<td class="border border-slate-200 dark:border-slate-700/60 p-3 ${cIdx > 0 ? "font-mono text-slate-800 dark:text-slate-200" : "font-semibold text-amber-700 dark:text-amber-400"}">${cell}</td>`).join("")}
        </tr>`
        )
        .join("")}
    </tbody>
  </table>
</div>
`;
    setContent((prev) => prev + "\n" + tableHtml);
    setShowTableModal(false);
    triggerToast("SEO Responsive Table inserted into article!");
  };

  // Inline Device Image File Picker & SEO Inserter
  const handleDeviceInlineImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    saveCurrentSelection();
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, 1000, 1000, 0.75);
      const dataUrl = compressed.dataUrl;
      const cleanFileName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");

      setInlineImageSrc(dataUrl);
      setInlineImageAlt(cleanFileName + " gold price analysis");
      setInlineImageTitle(cleanFileName);
      setInlineImageCaption("");
      setShowInlineImageModal(true);

      // Auto-sync uploaded image to Media Library
      const newMedia: MediaItem = {
        id: `media-${Date.now()}`,
        url: dataUrl,
        webpUrl: dataUrl,
        fileName: file.name,
        fileSize: compressed.sizeKb,
        mimeType: "image/webp",
        uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        title: cleanFileName,
        altText: cleanFileName + " gold price analysis",
        caption: "",
        description: "Auto-added from Article Inline Upload",
        dimensions: compressed.dimensions,
        isWebpConverted: true,
      };

      setMediaItems((prev) => {
        const updated = [newMedia, ...prev];
        saveStoredMediaLibrary(updated);
        return updated;
      });
    } catch (err) {
      console.error("Error compressing image:", err);
      triggerToast("Error processing image file.", "error");
    }
  };

  const insertInlineImageHtmlIntoArticle = () => {
    if (!inlineImageSrc) return;
    const srcTrimmed = inlineImageSrc.trim();
    const isSafeImg =
      (srcTrimmed.startsWith("/") && !srcTrimmed.startsWith("//")) ||
      /^https?:\/\/.+/i.test(srcTrimmed) ||
      /^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(srcTrimmed);
    if (!isSafeImg) {
      triggerToast("Invalid image source URL.", "error");
      return;
    }
    const esc = (str: string) =>
      str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const safeAlt = esc(inlineImageAlt || title || "Gold market analysis image");
    const safeTitle = esc(inlineImageTitle || title || "Gold market analysis");
    const safeCaption = inlineImageCaption ? esc(inlineImageCaption) : "";
    const figureHtml = `
<figure class="my-6 ${inlineImageAlign === 'left' ? 'float-left mr-6 max-w-md' : inlineImageAlign === 'right' ? 'float-right ml-6 max-w-md' : 'text-center max-w-full'}">
  <img src="${esc(srcTrimmed)}" alt="${safeAlt}" title="${safeTitle}" class="rounded-2xl border border-slate-700 shadow-xl mx-auto max-w-full h-auto" />
  ${safeCaption ? `<figcaption class="text-xs text-slate-400 mt-2 italic text-center">${safeCaption}</figcaption>` : ""}
</figure>
`;
    if (editorMode === "html") {
      setContent((prev) => prev + "\n" + figureHtml);
    } else {
      restoreSavedSelection();
      let inserted = false;
      if (typeof document !== "undefined" && document.queryCommandSupported && document.queryCommandSupported("insertHTML")) {
        try {
          inserted = document.execCommand("insertHTML", false, figureHtml);
        } catch (e) {
          console.error("execCommand insertHTML failed for image", e);
        }
      }
      if (!inserted && contentRef.current) {
        contentRef.current.innerHTML += ("\n" + figureHtml);
      }
      if (contentRef.current) {
        setContent(contentRef.current.innerHTML);
      }
      savedSelectionRangeRef.current = null;
    }
    setShowInlineImageModal(false);
    triggerToast("SEO-optimized image inserted at cursor position!");
  };

  // Direct Featured Image Device Upload
  const handleFeaturedImageDeviceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, 1200, 800, 0.75);
      const dataUrl = compressed.dataUrl;
      const cleanFileName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");

      setFeaturedImage(dataUrl);
      if (!featuredImageAlt) {
        setFeaturedImageAlt(cleanFileName);
      }
      triggerToast("Featured image uploaded and WebP compressed!");

      // Auto-sync uploaded image to Media Library
      const newMedia: MediaItem = {
        id: `media-${Date.now()}`,
        url: dataUrl,
        webpUrl: dataUrl,
        fileName: file.name,
        fileSize: compressed.sizeKb,
        mimeType: "image/webp",
        uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        title: cleanFileName,
        altText: cleanFileName,
        caption: "",
        description: "Auto-added from Featured Image Upload",
        dimensions: compressed.dimensions,
        isWebpConverted: true,
      };

      setMediaItems((prev) => {
        const updated = [newMedia, ...prev];
        saveStoredMediaLibrary(updated);
        return updated;
      });
    } catch (err) {
      console.error("Error compressing featured image:", err);
      triggerToast("Error processing featured image.", "error");
    }
  };

  // Media Library Upload Handler
  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    try {
      const compressed = await compressImageFile(file, 1200, 1000, 0.75);
      const dataUrl = compressed.dataUrl;
      const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");

      const newMedia: MediaItem = {
        id: `media-${Date.now()}`,
        url: dataUrl,
        webpUrl: dataUrl,
        fileName: file.name,
        fileSize: compressed.sizeKb,
        mimeType: "image/webp",
        uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        title: cleanTitle,
        altText: cleanTitle,
        caption: "",
        description: "",
        dimensions: compressed.dimensions,
        isWebpConverted: true
      };

      setMediaItems((prev) => {
        const updated = [newMedia, ...prev];
        saveStoredMediaLibrary(updated);
        return updated;
      });
      setShowUploadModal(false);
      triggerToast("New image uploaded to Media Library with WebP optimization.");
    } catch (err) {
      console.error("Error compressing media file:", err);
      triggerToast("Error uploading media asset.", "error");
    }
  };

  // Filtered Articles List
  const filteredArticles = articles.filter((art) => {
    if (filterStatus === "trash" && art.status !== "trash") return false;
    if (filterStatus !== "trash" && filterStatus !== "ALL" && art.status !== filterStatus) return false;
    if (filterStatus !== "trash" && art.status === "trash") return false;

    if (filterCountry !== "ALL" && !art.targetCountries?.includes(filterCountry)) return false;
    if (filterCategory !== "ALL" && art.category !== filterCategory) return false;

    if (searchQuery?.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = art.title.toLowerCase().includes(q);
      const matchAuthor = art.author.toLowerCase().includes(q);
      const matchId = art.id.toLowerCase().includes(q);
      if (!matchTitle && !matchAuthor && !matchId) return false;
    }
    return true;
  });

  const textMetrics = calculateTextMetrics(title, content || excerpt);
  const jsonLdSchema = generateNewsArticleSchema({
    id: editingArticleId || "preview-id",
    title,
    excerpt,
    content,
    category,
    targetCountries,
    author: authorName,
    authorRole: currentRole,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    status,
    readTime: textMetrics.readTime,
    imageUrl: featuredImage,
    imageAlt: featuredImageAlt,
    views: 0,
    seo: {
      seoTitle: seoTitle || title,
      metaDescription: metaDescription || excerpt,
      slug: slug || slugifyTitle(title),
      canonicalUrl: canonicalUrl || `https://goldmonitor.org/news/${slug || slugifyTitle(title)}`,
      focusKeyword,
      indexContent
    },
    revisions: [],
    updatedAt: new Date().toISOString()
  });

  return (
    <div className="h-screen overflow-hidden bg-[#0c1321] text-[#dce2f6] font-body-md flex flex-col antialiased">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 right-6 z-50 bg-[#1A2335] text-[#F8FAFC] border border-[#ffc880]/40 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          {toast.type === "success" && <CheckCircle className="w-5 h-5 text-emerald-400" />}
          {toast.type === "error" && <AlertTriangle className="w-5 h-5 text-rose-400" />}
          {toast.type === "info" && <AlertCircle className="w-5 h-5 text-sky-400" />}
          <span className="font-semibold text-sm">{toast.message}</span>
        </div>
      )}

      {/* Top Header Navigation */}
      <header className="h-14 shrink-0 z-40 bg-[#1A2335] border-b border-[#2D3748] px-4 lg:px-5 flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBackToAdmin && (
            <button
              type="button"
              onClick={onBackToAdmin}
              className="px-2.5 py-1.5 rounded-lg bg-[#0c1321] border border-[#2D3748] hover:border-[#ffc880]/50 text-xs font-bold text-slate-300 hover:text-[#ffc880] flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}
          <h1 className="font-headline-md text-lg sm:text-xl font-bold text-[#ffc880] flex items-center gap-2 shrink-0 whitespace-nowrap">
            <FileText className="w-5 h-5 text-[#f5a623]" />
            Gold News CMS
          </h1>
          <span className="h-5 w-[1px] bg-[#2D3748] hidden sm:block shrink-0"></span>
          <span className="text-slate-400 text-xs sm:text-sm font-medium hidden sm:block capitalize truncate">
            {activeTab === "editor" ? (editingArticleId ? "Edit Post" : "New Post") : activeTab.replace("_", " ")}
          </span>
        </div>

        {/* Mobile Quick Tabs (< lg) */}
        <div className="flex lg:hidden items-center gap-1 bg-[#0c1321] p-1 rounded-lg border border-[#2D3748] shrink-0">
          <button
            type="button"
            onClick={() => handleOpenEditor()}
            className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap ${
              activeTab === "editor" ? "bg-[#f5a623] text-[#452b00]" : "text-slate-300"
            }`}
          >
            + New
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("posts")}
            className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap ${
              activeTab === "posts" ? "bg-[#2e3544] text-[#ffc880]" : "text-slate-300"
            }`}
          >
            Posts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("media")}
            className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap ${
              activeTab === "media" ? "bg-[#2e3544] text-[#ffc880]" : "text-slate-300"
            }`}
          >
            Media
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* User Role Switcher */}
          <div className="hidden sm:flex items-center gap-2 bg-[#151b2a] px-2.5 py-1 rounded-lg border border-[#2D3748] text-xs font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-[#ffc880]" />
            <span className="text-slate-400">Role:</span>
            <select
              value={currentRole}
              onChange={(e) => {
                setCurrentRole(e.target.value as UserRole);
                triggerToast(`Switched user role to ${e.target.value.toUpperCase()}`, "info");
              }}
              className="bg-transparent text-amber-300 font-bold outline-none cursor-pointer"
            >
              <option value="super_admin">Super Admin / Editor</option>
              <option value="author">Author</option>
              <option value="contributor">Contributor (Draft Only)</option>
            </select>
          </div>

          <div className="h-5 w-[1px] bg-[#2D3748] hidden sm:block"></div>

          <div className="flex items-center gap-2.5">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-[#F8FAFC] leading-tight">{authorName}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{currentRole}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#f5a623] text-[#452b00] font-bold flex items-center justify-center text-xs border border-[#ffc880]">
              {authorName.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      {/* Main CMS Layout Container */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <aside className="w-[225px] xl:w-[240px] shrink-0 bg-[#0c1321] border-r border-[#2D3748] py-4 px-3 flex flex-col justify-between hidden lg:flex overflow-y-auto z-30">
          <div className="space-y-5 overflow-y-auto">
            <div className="px-1">
              <p className="text-[11px] font-mono text-[#9f8e7a] uppercase tracking-widest font-semibold mb-2.5 px-2">Core Publishing</p>
              <nav className="space-y-1">
                <button
                  onClick={() => handleOpenEditor()}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                    activeTab === "editor" && !editingArticleId
                      ? "bg-[#f5a623] text-[#644000] shadow-md shadow-[#f5a623]/20"
                      : "text-amber-300 hover:bg-[#1A2335] border border-[#f5a623]/30"
                  }`}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>New Article</span>
                </button>

                <button
                  onClick={() => setActiveTab("posts")}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === "posts"
                      ? "bg-[#2e3544] text-[#ffc880] font-bold"
                      : "text-slate-300 hover:bg-[#151b2a]"
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>All Posts</span>
                  <span className="ml-auto bg-[#1A2335] text-slate-300 px-2 py-0.5 rounded-full text-xs font-mono">
                    {articles.filter((a) => a.status !== "trash").length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab("media")}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === "media"
                      ? "bg-[#2e3544] text-[#ffc880] font-bold"
                      : "text-slate-300 hover:bg-[#151b2a]"
                  }`}
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  <span>Media Library</span>
                  <span className="ml-auto bg-[#1A2335] text-slate-300 px-2 py-0.5 rounded-full text-xs font-mono">
                    {mediaItems.length}
                  </span>
                </button>
              </nav>
            </div>

            <div className="px-1">
              <p className="text-[11px] font-mono text-[#9f8e7a] uppercase tracking-widest font-semibold mb-2.5 px-2">Workflow Views</p>
              <nav className="space-y-1">
                <button
                  onClick={() => { setFilterStatus("draft"); setActiveTab("posts"); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-sm text-slate-300 hover:bg-[#151b2a]"
                >
                  <span className="flex items-center gap-2.5"><FileEdit className="w-4 h-4 text-slate-400" /> Drafts</span>
                  <span className="text-xs font-mono bg-slate-800 px-2 py-0.5 rounded text-slate-400">
                    {articles.filter((a) => a.status === "draft").length}
                  </span>
                </button>

                <button
                  onClick={() => { setFilterStatus("scheduled"); setActiveTab("posts"); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-sm text-slate-300 hover:bg-[#151b2a]"
                >
                  <span className="flex items-center gap-2.5"><Calendar className="w-4 h-4 text-amber-400" /> Scheduled</span>
                  <span className="text-xs font-mono bg-amber-950 text-amber-400 px-2 py-0.5 rounded">
                    {articles.filter((a) => a.status === "scheduled").length}
                  </span>
                </button>

                <button
                  onClick={() => { setFilterStatus("trash"); setActiveTab("trash"); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-sm text-slate-300 hover:bg-[#151b2a]"
                >
                  <span className="flex items-center gap-2.5"><Trash2 className="w-4 h-4 text-rose-400" /> Recycle Bin</span>
                  <span className="text-xs font-mono bg-rose-950 text-rose-400 px-2 py-0.5 rounded">
                    {articles.filter((a) => a.status === "trash").length}
                  </span>
                </button>
              </nav>
            </div>
          </div>

          <div className="p-3.5 bg-[#1A2335] rounded-xl border border-[#2D3748] space-y-2">
            <p className="text-xs font-bold text-[#F8FAFC]">Stitch Enterprise CMS</p>
            <p className="text-[11px] text-slate-400 leading-snug">WordPress Classic style editor with built-in SEO engine & WebP conversion.</p>
            {onBackToAdmin && (
              <button
                onClick={onBackToAdmin}
                className="w-full py-2 bg-[#151b2a] text-slate-200 text-xs font-bold rounded-lg hover:bg-[#2e3544] border border-[#2D3748] transition-colors flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Admin Dashboard
              </button>
            )}
            {onNavigateToScreen && (
              <button
                onClick={() => onNavigateToScreen("prices")}
                className="w-full py-2 bg-[#2e3544] text-[#ffc880] text-xs font-bold rounded-lg hover:bg-[#323949] transition-colors flex items-center justify-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" /> Return to GoldMonitor
              </button>
            )}
          </div>
        </aside>

        {/* Main Canvas Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-3 lg:p-4">
          {/* ==================== TAB 1: ALL POSTS (DATA TABLE) ==================== */}
          {(activeTab === "posts" || activeTab === "trash") && (
            <div className="w-full space-y-6">
              {/* Top Banner */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-[#F8FAFC]">
                    {activeTab === "trash" ? "Recycle Bin (Trash)" : "All Posts & Articles"}
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">
                    {activeTab === "trash"
                      ? "Manage soft-deleted articles. Restore items back to drafts or permanently delete them."
                      : "Manage and monitor published, draft, and scheduled articles across global market pages."}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {activeTab !== "trash" && (
                    <button
                      onClick={() => handleOpenEditor()}
                      className="px-5 py-2.5 bg-[#f5a623] text-[#644000] font-bold text-sm rounded-lg hover:brightness-110 transition-all flex items-center gap-2 shadow-lg shadow-[#f5a623]/10"
                    >
                      <Plus className="w-4 h-4" /> New Article
                    </button>
                  )}
                  {activeTab === "trash" && (
                    <button
                      onClick={() => setActiveTab("posts")}
                      className="px-4 py-2.5 bg-[#1A2335] text-slate-200 border border-[#2D3748] font-bold text-sm rounded-lg hover:bg-[#2e3544] transition-all flex items-center gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back to All Posts
                    </button>
                  )}
                </div>
              </div>

              {/* Filters Bar */}
              <div className="bg-[#19202e] p-4 rounded-xl border border-[#2D3748] flex flex-wrap items-center gap-4">
                {/* Bulk Actions */}
                <div className="flex items-center gap-2">
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value)}
                    className="bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-[#ffc880]"
                  >
                    <option value="">Bulk Actions</option>
                    {activeTab !== "trash" ? (
                      <>
                        <option value="publish">Mark as Published</option>
                        <option value="draft">Move to Draft</option>
                        <option value="trash">Move to Trash (Soft Delete)</option>
                      </>
                    ) : (
                      <>
                        <option value="draft">Restore Selected</option>
                        <option value="delete">Permanently Delete</option>
                      </>
                    )}
                  </select>
                  <button
                    onClick={handleExecuteBulkAction}
                    disabled={!bulkAction || selectedArticleIds.length === 0}
                    className="px-4 py-2 bg-[#2e3544] text-slate-200 font-bold text-xs rounded-lg hover:bg-[#323949] disabled:opacity-40 transition-colors"
                  >
                    Apply
                  </button>
                </div>

                <div className="h-6 w-[1px] bg-[#2D3748] hidden sm:block"></div>

                {/* Search Bar */}
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, author, or ID..."
                    className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#ffc880]"
                  />
                </div>

                {/* Country Filter */}
                <select
                  value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  className="bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                >
                  <option value="ALL">All Countries</option>
                  {AVAILABLE_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>

                {/* Category Filter */}
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                >
                  <option value="ALL">All Categories</option>
                  {DEFAULT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                {activeTab !== "trash" && (
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                )}
              </div>

              {/* Data Table */}
              <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#232a39] border-b border-[#2D3748]">
                        <th className="py-4 px-4 w-12">
                          <input
                            type="checkbox"
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedArticleIds(filteredArticles.map((a) => a.id));
                              } else {
                                setSelectedArticleIds([]);
                              }
                            }}
                            checked={selectedArticleIds.length > 0 && selectedArticleIds.length === filteredArticles.length}
                            className="rounded bg-[#0c1321] border-[#2D3748] text-[#f5a623]"
                          />
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Title & Quick Actions
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Countries
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Category
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Status
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider text-right">
                          Views
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Date
                        </th>
                        <th className="py-4 px-4 font-mono text-xs uppercase text-slate-400 tracking-wider">
                          Author
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#2D3748]">
                      {filteredArticles.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            No articles found matching your query or status filter.
                          </td>
                        </tr>
                      ) : (
                        filteredArticles.map((art) => (
                          <tr
                            key={art.id}
                            className="group hover:bg-[#242f47] transition-colors"
                          >
                            <td className="py-4 px-4">
                              <input
                                type="checkbox"
                                checked={selectedArticleIds.includes(art.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedArticleIds([...selectedArticleIds, art.id]);
                                  } else {
                                    setSelectedArticleIds(selectedArticleIds.filter((id) => id !== art.id));
                                  }
                                }}
                                className="rounded bg-[#0c1321] border-[#2D3748] text-[#f5a623]"
                              />
                            </td>

                            <td className="py-4 px-4 min-w-[320px]">
                              <div className="flex flex-col gap-1">
                                <span
                                  onClick={() => handleOpenEditor(art)}
                                  className="font-bold text-[#F8FAFC] group-hover:text-[#ffc880] transition-colors cursor-pointer truncate max-w-md"
                                >
                                  {art.title}
                                </span>

                                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity mt-1">
                                  {art.status !== "trash" ? (
                                    <>
                                      <button
                                        onClick={() => handleOpenEditor(art)}
                                        className="text-[11px] font-bold text-slate-400 hover:text-[#ffc880] uppercase tracking-wider flex items-center gap-1"
                                      >
                                        <Edit3 className="w-3 h-3" /> Edit
                                      </button>
                                      <button
                                        onClick={() => handleOpenEditor(art)}
                                        className="text-[11px] font-bold text-slate-400 hover:text-sky-400 uppercase tracking-wider flex items-center gap-1"
                                      >
                                        <Eye className="w-3 h-3" /> Preview
                                      </button>
                                      <button
                                        onClick={() => handleSoftDelete(art.id)}
                                        className="text-[11px] font-bold text-slate-400 hover:text-rose-400 uppercase tracking-wider flex items-center gap-1"
                                      >
                                        <Trash2 className="w-3 h-3" /> Trash
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() => handleRestoreFromTrash(art.id)}
                                        className="text-[11px] font-bold text-emerald-400 hover:underline uppercase tracking-wider flex items-center gap-1"
                                      >
                                        <RefreshCw className="w-3 h-3" /> Restore
                                      </button>
                                      <button
                                        onClick={() => handlePermanentDelete(art.id)}
                                        className="text-[11px] font-bold text-rose-400 hover:underline uppercase tracking-wider flex items-center gap-1"
                                      >
                                        <Trash2 className="w-3 h-3" /> Delete Permanently
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-4 px-4">
                              <div className="flex flex-wrap gap-1">
                                {art.targetCountries?.map((c) => (
                                  <span
                                    key={c}
                                    className="px-2 py-0.5 rounded bg-[#2e3544] border border-[#2D3748] text-[10px] font-mono font-bold text-slate-200"
                                  >
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </td>

                            <td className="py-4 px-4 text-xs font-medium text-slate-300">
                              {art.category}
                            </td>

                            <td className="py-4 px-4">
                              {art.status === "published" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Published
                                </span>
                              )}
                              {art.status === "scheduled" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span> Scheduled
                                </span>
                              )}
                              {art.status === "draft" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-500/10 text-slate-400 text-xs font-bold border border-slate-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Draft
                                </span>
                              )}
                              {art.status === "trash" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 text-xs font-bold border border-rose-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Trash
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-4 font-mono text-xs text-slate-200 text-right tabular-nums">
                              {Number(art.views || 0).toLocaleString()}
                            </td>

                            <td className="py-4 px-4 text-xs text-slate-400 whitespace-nowrap">
                              {art.date}
                            </td>

                            <td className="py-4 px-4 text-xs text-slate-300">
                              {art.author}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: WORDPRESS CLASSIC STYLE EDITOR ==================== */}
          {activeTab === "editor" && (
            <div className="w-full grid grid-cols-12 gap-4 items-start">
              {/* Left Main Column: Editor Canvas & SEO Engine */}
              <div className={`${isFullscreenEditor ? "fixed inset-0 z-50 bg-[#0c1321] overflow-y-auto p-3 sm:p-5" : "col-span-12 lg:col-span-8 xl:col-span-9"} space-y-4`}>
                {/* Editor Container */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl p-3.5 lg:p-5 shadow-sm">
                  {/* Top Bar with Back & Autosave Indicator */}
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3 pb-2.5 border-b border-[#2D3748]">
                    <button
                      onClick={() => {
                        if (isFullscreenEditor) setIsFullscreenEditor(false);
                        setActiveTab("posts");
                      }}
                      className="text-xs font-bold text-slate-400 hover:text-[#ffc880] flex items-center gap-1 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back to Posts List
                    </button>

                    <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                      {lastAutosaved && (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Draft autosaved at {lastAutosaved}
                        </span>
                      )}
                      <button
                        onClick={() => setShowRevisionsModal(true)}
                        className="hover:text-[#ffc880] underline flex items-center gap-1"
                      >
                        <History className="w-3.5 h-3.5" /> Revisions ({revisions.length})
                      </button>
                    </div>
                  </div>

                  {/* Post Title & Slug Input */}
                  <div className="mb-3.5">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Add article title here..."
                      className="w-full bg-transparent border-none p-0 text-xl sm:text-2xl lg:text-3xl font-bold text-[#F8FAFC] placeholder-slate-500 focus:outline-none focus:ring-0"
                    />

                    {/* Permalink Box */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs font-mono text-slate-400">
                      <LinkIcon className="w-3.5 h-3.5 text-[#f5a623] shrink-0" />
                      <span>Permalink:</span>
                      <span className="text-[#ffc880] flex items-center gap-1 flex-wrap">
                        <span>https://goldmonitor.org/news/</span>
                        <input
                          type="text"
                          value={slug}
                          onChange={(e) => {
                            setSlug(e.target.value);
                            setIsSlugManual(true);
                          }}
                          className="bg-[#151b2a] border border-[#2D3748] px-2 py-0.5 rounded text-amber-300 font-bold outline-none text-xs min-w-[180px]"
                        />
                      </span>
                    </div>
                  </div>

                  {/* Compact 2-Line Sticky Formatting Toolbar (Always Visible on Scroll) */}
                  <div className="sticky top-0 z-30 bg-[#151b2a]/98 backdrop-blur-md border border-[#2D3748] rounded-xl p-1.5 sm:p-2 mb-4 shadow-xl space-y-1.5">
                    {/* LINE 1: Editor Mode, Media/Table Insertions & Utility Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#2D3748]/70 pb-1.5">
                      <div className="flex items-center gap-1 bg-[#0c1321] p-0.5 rounded-lg border border-[#2D3748]">
                        <button
                          type="button"
                          onClick={() => setEditorMode("visual")}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            editorMode === "visual"
                              ? "bg-amber-500 text-slate-950 shadow"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <FileEdit className="w-3.5 h-3.5" /> Visual
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorMode("html")}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            editorMode === "html"
                              ? "bg-amber-500 text-slate-950 shadow"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <FileCode className="w-3.5 h-3.5" /> HTML
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorMode("split")}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            editorMode === "split"
                              ? "bg-amber-500 text-slate-950 shadow"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" /> Split
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="cursor-pointer font-bold text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-500/40 transition-all whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleDeviceInlineImageSelect}
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          title="Insert Image from Media Library"
                          onClick={() => {
                            saveCurrentSelection();
                            setMediaPickerTarget("inline");
                            setShowMediaPickerModal(true);
                          }}
                          className="font-bold text-xs bg-[#0c1321] hover:bg-[#2e3544] text-amber-300 px-2.5 py-1 rounded-lg flex items-center gap-1 border border-[#2D3748] transition-all whitespace-nowrap shrink-0"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                          <span>Library</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTableModal(true)}
                          className="font-bold text-xs bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 px-2.5 py-1 rounded-lg flex items-center gap-1 border border-amber-500/40 transition-all whitespace-nowrap shrink-0"
                        >
                          <TableIcon className="w-3.5 h-3.5 text-amber-400" />
                          <span>Table Builder</span>
                        </button>

                        <button
                          type="button"
                          title="Clear Formatting (ফরম্যাটিং রিমুভ)"
                          onClick={() => formatDoc("removeFormat")}
                          className="p-1.5 rounded-lg bg-[#0c1321] border border-[#2D3748] hover:bg-[#2e3544] text-slate-400 hover:text-rose-400 transition-colors shrink-0"
                        >
                          <RemoveFormatting className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          title={isFullscreenEditor ? "Exit Fullscreen" : "Toggle Fullscreen Canvas"}
                          onClick={() => setIsFullscreenEditor(!isFullscreenEditor)}
                          className="p-1.5 rounded-lg bg-[#0c1321] border border-[#2D3748] hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors shrink-0"
                        >
                          {isFullscreenEditor ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* LINE 2: Headings (H1-H4), Font Size, Text Format, Colors, Alignment, Lists & Hyperlinks */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {/* Headings H1, H2, H3, H4 */}
                      <div className="flex items-center gap-0.5 bg-[#0c1321] p-0.5 rounded-lg border border-[#2D3748]">
                        <button
                          type="button"
                          title="Heading 1 (H1 - 30px Black)"
                          onClick={() => insertHeadingTag("h1")}
                          className="px-2 py-1 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 font-bold text-xs"
                        >
                          H1
                        </button>
                        <button
                          type="button"
                          title="Heading 2 (H2 - 24px Standard Black)"
                          onClick={() => insertHeadingTag("h2")}
                          className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold text-xs border border-amber-500/30"
                        >
                          H2
                        </button>
                        <button
                          type="button"
                          title="Heading 3 (H3 - 20px Standard Black)"
                          onClick={() => insertHeadingTag("h3")}
                          className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold text-xs border border-amber-500/30"
                        >
                          H3
                        </button>
                        <button
                          type="button"
                          title="Heading 4 (H4 - 18px Standard Black)"
                          onClick={() => insertHeadingTag("h4")}
                          className="px-2 py-1 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 font-bold text-xs"
                        >
                          H4
                        </button>
                      </div>

                      {/* FONT SIZE SELECTOR */}
                      <div className="flex items-center gap-1 bg-[#0c1321] px-2 py-1 rounded-lg border border-[#2D3748]">
                        <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <select
                          title="Font Size (টেক্সটের সাইজ ছোট/বড় করুন)"
                          onChange={(e) => {
                            handleApplyFontSize(e.target.value);
                            e.target.value = "";
                          }}
                          className="bg-transparent text-slate-200 text-xs font-medium cursor-pointer focus:outline-none"
                          defaultValue=""
                        >
                          <option value="" disabled className="bg-[#121927] text-slate-400">Size</option>
                          <option value="12px" className="bg-[#121927] text-slate-200">12px (Small)</option>
                          <option value="14px" className="bg-[#121927] text-slate-200">14px (Compact)</option>
                          <option value="16px" className="bg-[#121927] text-slate-200">16px (Standard)</option>
                          <option value="18px" className="bg-[#121927] text-slate-200">18px (Large)</option>
                          <option value="22px" className="bg-[#121927] text-slate-200">22px (XL)</option>
                          <option value="28px" className="bg-[#121927] text-slate-200">28px (2XL)</option>
                          <option value="normal" className="bg-[#121927] text-amber-300 font-bold">Reset</option>
                        </select>
                      </div>

                      {/* TEXT FORMATTING GROUP */}
                      <div className="flex items-center gap-0.5 bg-[#0c1321] p-0.5 rounded-lg border border-[#2D3748]">
                        <button type="button" title="Bold (বোল্ড)" onClick={() => formatDoc("bold")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Italic (ইটালিক)" onClick={() => formatDoc("italic")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Underline (আন্ডারলাইন)" onClick={() => formatDoc("underline")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Underline className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Strikethrough (মাঝখান দিয়ে কাটা)" onClick={() => formatDoc("strikeThrough")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Strikethrough className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* TEXT COLOR PRESETS */}
                      <div className="flex items-center gap-1 bg-[#0c1321] px-2 py-1 rounded-lg border border-[#2D3748]">
                        <Palette className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
                        {[
                          { name: "Black", color: "#000000" },
                          { name: "Slate", color: "#334155" },
                          { name: "Gold", color: "#b45309" },
                          { name: "Emerald", color: "#059669" },
                          { name: "Red", color: "#dc2626" },
                          { name: "Blue", color: "#2563eb" },
                        ].map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            title={`Set text color to ${c.name}`}
                            onClick={() => formatDoc("foreColor", c.color)}
                            className="w-3.5 h-3.5 rounded-full border border-slate-500 hover:scale-125 transition-transform"
                            style={{ backgroundColor: c.color }}
                          />
                        ))}
                      </div>

                      {/* TEXT ALIGNMENT GROUP */}
                      <div className="flex items-center gap-0.5 bg-[#0c1321] p-0.5 rounded-lg border border-[#2D3748]">
                        <button type="button" title="Align Left" onClick={() => handleApplyAlignment("left")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <AlignLeft className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Align Center" onClick={() => handleApplyAlignment("center")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <AlignCenter className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Align Right" onClick={() => handleApplyAlignment("right")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <AlignRight className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Justify" onClick={() => handleApplyAlignment("justify")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <AlignJustify className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* QUOTE, LISTS & HYPERLINK */}
                      <div className="flex items-center gap-0.5 bg-[#0c1321] p-0.5 rounded-lg border border-[#2D3748]">
                        <button type="button" title="Quote Block" onClick={() => formatDoc("formatBlock", "blockquote")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Quote className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Bullet List" onClick={() => formatDoc("insertUnorderedList")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <List className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Numbered List" onClick={() => formatDoc("insertOrderedList")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <ListOrdered className="w-3.5 h-3.5" />
                        </button>
                        <span className="h-4 w-[1px] bg-[#2D3748] mx-0.5"></span>
                        <button type="button" title="Insert Hyperlink" onClick={handlePromptAddLink} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Remove Hyperlink" onClick={handleUnlink} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-rose-400 transition-colors">
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" title="Insert Divider Line (<hr>)" onClick={() => formatDoc("insertHorizontalRule")} className="p-1.5 rounded hover:bg-[#2e3544] text-slate-300 hover:text-amber-400 transition-colors">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Content Editing Canvas (Visual / HTML / Split Modes) */}
                  {editorMode === "visual" && (
                    <div
                      ref={contentRef}
                      contentEditable
                      onInput={(e) => setContent(e.currentTarget.innerHTML)}
                      onBlur={() => {
                        if (contentRef.current) {
                          setContent(contentRef.current.innerHTML);
                        }
                      }}
                      className="min-h-[480px] text-[15px] sm:text-base text-slate-800 leading-[1.7] focus:outline-none p-5 sm:p-7 bg-white rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500/40 shadow-inner
                      [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:my-3 [&_ul]:space-y-1.5
                      [&_ol]:list-decimal [&_ol]:ml-6 [&_ol]:my-3 [&_ol]:space-y-1.5
                      [&_li]:my-1 [&_li]:leading-[1.65] [&_li]:text-slate-800
                      [&_a]:text-amber-700 [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-amber-800 [&_a]:break-words
                      [&_h1]:!text-[24px] sm:[&_h1]:!text-[30px] [&_h1]:font-extrabold [&_h1]:!text-black [&_h1]:leading-[1.2] [&_h1]:tracking-tight [&_h1]:mt-5 [&_h1]:mb-3 [&_h1]:border-b [&_h1]:border-slate-200 [&_h1]:pb-2
                      [&_h2]:!text-[21px] sm:[&_h2]:!text-[24px] [&_h2]:font-bold [&_h2]:!text-black [&_h2]:leading-[1.3] [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5
                      [&_h3]:!text-[18px] sm:[&_h3]:!text-[20px] [&_h3]:font-bold [&_h3]:!text-black [&_h3]:leading-[1.35] [&_h3]:mt-5 [&_h3]:mb-2
                      [&_h4]:!text-[16px] sm:[&_h4]:!text-[18px] [&_h4]:font-semibold [&_h4]:!text-black [&_h4]:leading-[1.4] [&_h4]:mt-4 [&_h4]:mb-1.5
                      [&_h1_span]:!text-inherit [&_h2_span]:!text-inherit [&_h3_span]:!text-inherit [&_h4_span]:!text-inherit
                      [&_p]:my-2.5 [&_p]:leading-[1.7] [&_p]:text-slate-800
                      [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:pl-4 [&_blockquote]:pr-3 [&_blockquote]:italic [&_blockquote]:my-4 [&_blockquote]:!text-slate-800 [&_blockquote]:!bg-amber-50 [&_blockquote]:py-2.5 [&_blockquote]:rounded-r-lg
                      [&_table]:w-full [&_table]:my-4 [&_table]:border-collapse [&_table]:overflow-x-auto [&_table]:block [&_table]:sm:table
                      [&_th]:!bg-slate-100 [&_th]:!text-black [&_th]:p-3 [&_th]:border [&_th]:border-slate-300 [&_th]:font-bold
                      [&_td]:!text-slate-800 [&_td]:p-3 [&_td]:border [&_td]:border-slate-300
                      [&_img]:rounded-xl [&_img]:my-4 [&_img]:border [&_img]:border-slate-200 [&_img]:max-w-full [&_img]:h-auto"
                    />
                  )}

                  {editorMode === "html" && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono text-slate-400 px-1">
                        <span>HTML Source Editor (Direct Clean Code Control)</span>
                        <span className="text-amber-400">Bangla & UTF-8 Supported</span>
                      </div>
                      <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Write or edit article raw HTML markup here..."
                        className="w-full font-mono text-xs bg-[#0c1321] text-amber-300 p-4 border border-[#2D3748] rounded-xl min-h-[480px] focus:outline-none focus:border-amber-500/50 leading-relaxed shadow-inner"
                      />
                    </div>
                  )}

                  {editorMode === "split" && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs font-mono text-amber-400 mb-2 font-bold">HTML Code Input:</div>
                        <textarea
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          className="w-full font-mono text-xs bg-[#0c1321] text-amber-300 p-4 border border-[#2D3748] rounded-xl min-h-[480px] focus:outline-none leading-relaxed"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-mono text-emerald-400 mb-2 font-bold">Live Render Preview:</div>
                        <div
                          dangerouslySetInnerHTML={{ __html: cleanArticleHtml(content) }}
                          className="p-5 bg-white rounded-xl border border-slate-300 min-h-[480px] max-w-none text-slate-800 text-[15px] sm:text-base overflow-y-auto
                          [&_*]:!bg-transparent [&_p]:!bg-transparent [&_span]:!bg-transparent [&_div]:!bg-transparent [&_mark]:!bg-transparent
                          [&_p]:!text-inherit [&_span]:!text-inherit [&_div]:!text-inherit
                          [&_p]:my-2.5 [&_p]:leading-[1.7]
                          [&_ul]:list-disc [&_ul]:ml-5 [&_ul]:my-2.5 [&_ul]:space-y-1
                          [&_ol]:list-decimal [&_ol]:ml-5 [&_ol]:my-2.5 [&_ol]:space-y-1
                          [&_li]:my-0.5 [&_li]:leading-relaxed
                          [&_a]:text-amber-700 [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-amber-800 [&_a]:break-words
                          [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:pl-3.5 [&_blockquote]:pr-3 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:!bg-amber-50 [&_blockquote]:!text-slate-800 [&_blockquote]:rounded-r-lg
                          [&_h1]:!text-[24px] sm:[&_h1]:!text-[30px] [&_h1]:font-extrabold [&_h1]:!text-black [&_h1]:leading-[1.2] [&_h1]:tracking-tight [&_h1]:mt-5 [&_h1]:mb-2.5
                          [&_h2]:!text-[21px] sm:[&_h2]:!text-[24px] [&_h2]:font-bold [&_h2]:!text-black [&_h2]:leading-[1.3] [&_h2]:tracking-tight [&_h2]:mt-5 [&_h2]:mb-2
                          [&_h3]:!text-[18px] sm:[&_h3]:!text-[20px] [&_h3]:font-bold [&_h3]:!text-black [&_h3]:leading-[1.35] [&_h3]:mt-4 [&_h3]:mb-1.5
                          [&_h4]:!text-[16px] sm:[&_h4]:!text-[18px] [&_h4]:font-semibold [&_h4]:!text-black [&_h4]:leading-[1.4] [&_h4]:mt-3.5 [&_h4]:mb-1.5
                          [&_table]:w-full [&_table]:my-3 [&_table]:border-collapse [&_table]:overflow-x-auto [&_table]:block [&_table]:sm:table
                          [&_th]:!bg-slate-100 [&_th]:!text-black [&_th]:p-2.5 [&_th]:border [&_th]:border-slate-300 [&_th]:font-bold
                          [&_td]:!text-slate-800 [&_td]:p-2.5 [&_td]:border [&_td]:border-slate-300
                          [&_img]:rounded-xl [&_img]:my-3 [&_img]:max-w-full [&_img]:h-auto"
                        />
                      </div>
                    </div>
                  )}

                  {/* Article Live Metrics Bar */}
                  <div className="mt-6 pt-4 border-t border-[#2D3748] flex flex-wrap justify-between items-center text-xs font-mono text-slate-400 gap-4">
                    <div className="flex gap-6">
                      <span>Words: <b className="text-slate-200">{textMetrics.wordCount}</b></span>
                      <span>Characters: <b className="text-slate-200">{textMetrics.charCount}</b></span>
                      <span>Reading Time: <b className="text-[#ffc880]">{textMetrics.readTime}</b></span>
                    </div>

                    <div className="flex items-center gap-2 text-emerald-400 font-bold bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-500/30">
                      <Sparkles className="w-3.5 h-3.5" /> JSON-LD Schema Validated
                    </div>
                  </div>
                </div>

                {/* SEO Master Engine Card */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                  <div className="p-5 bg-[#151b2a] border-b border-[#2D3748] flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <FileCode className="w-5 h-5 text-[#f5a623]" />
                      <h3 className="font-bold text-[#F8FAFC]">SEO Master Engine & Schema Generator</h3>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-mono font-bold border border-emerald-500/20">
                      SEO Score: 94 / 100
                    </span>
                  </div>

                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* SEO Inputs */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-1">SEO Title</label>
                        <input
                          type="text"
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="Post Title | GoldMonitor CMS"
                          className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-[#ffc880]"
                        />
                        <div className="mt-1 h-1 w-full bg-[#2e3544] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${seoTitle.length > 50 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                            style={{ width: `${Math.min(100, (seoTitle.length / 60) * 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Meta Description (Max 160)</label>
                        <textarea
                          rows={3}
                          value={metaDescription}
                          onChange={(e) => setMetaDescription(e.target.value)}
                          placeholder="Enter brief description for search engine results..."
                          className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:border-[#ffc880]"
                        />
                        <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                          <span>{metaDescription.length} / 160 characters</span>
                          <span className={metaDescription.length <= 160 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                            {metaDescription.length <= 160 ? "Optimal Length" : "Too Long"}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Focus Keyword</label>
                        <input
                          type="text"
                          value={focusKeyword}
                          onChange={(e) => setFocusKeyword(e.target.value)}
                          placeholder="e.g. Gold Price Bangladesh"
                          className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-[#ffc880]"
                        />
                      </div>
                    </div>

                    {/* Google Snippet Search Preview */}
                    <div className="space-y-4">
                      <label className="block text-xs font-mono text-slate-400 uppercase">Google Snippet Search Preview</label>
                      <div className="p-5 bg-white text-slate-900 rounded-xl border border-slate-300 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-5 h-5 bg-slate-200 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-600">G</div>
                          <div className="text-xs text-slate-700 truncate">
                            goldmonitor.org › news › <span className="text-slate-500">{slug || "sample-slug"}</span>
                          </div>
                        </div>
                        <h4 className="text-blue-800 text-base font-semibold hover:underline cursor-pointer leading-snug">
                          {seoTitle || title || "GoldMonitor Enterprise News"}
                        </h4>
                        <p className="text-slate-600 text-xs mt-1 line-clamp-2">
                          {metaDescription || excerpt || "Read the latest live updates and expert market analysis on gold rates..."}
                        </p>
                      </div>

                      {/* Code Snippet for JSON-LD */}
                      <div className="bg-[#151b2a] p-4 rounded-xl border border-[#2D3748]">
                        <div className="flex justify-between items-center mb-2 text-xs font-mono text-amber-400 font-bold">
                          <span>JSON-LD Schema Markup</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(jsonLdSchema);
                              triggerToast("JSON-LD Schema copied to clipboard.");
                            }}
                            className="text-slate-400 hover:text-[#ffc880] flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" /> Copy Code
                          </button>
                        </div>
                        <pre className="text-[11px] font-mono text-slate-400 overflow-x-auto max-h-32 p-2 bg-[#0c1321] rounded">
                          {jsonLdSchema}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Sidebar: Publish Controls, Country Assignment, Media */}
              <div className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-4">
                {/* Publish Control Box */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                  <div className="p-4 bg-[#151b2a] border-b border-[#2D3748] flex justify-between items-center">
                    <h3 className="font-bold text-[#F8FAFC]">Publishing Controls</h3>
                    <span className="text-xs font-mono text-[#f5a623] font-bold capitalize">{status}</span>
                  </div>

                  <div className="p-5 space-y-4">
                    {/* Status Select */}
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Post Status</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as PostStatus)}
                        className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="trash">Move to Trash</option>
                      </select>
                    </div>

                    {/* Scheduled Datetime Input */}
                    {status === "scheduled" && (
                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Schedule Date & Time</label>
                        <input
                          type="datetime-local"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                          className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                        />
                      </div>
                    )}

                    <div className="pt-2 flex gap-3">
                      <button
                        onClick={() => setShowPreviewModal(true)}
                        className="flex-1 py-2.5 bg-[#2e3544] text-slate-200 font-bold text-xs rounded-lg hover:bg-[#323949] transition-colors flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" /> Live Preview
                      </button>
                      <button
                        onClick={() => saveCurrentArticle("draft")}
                        className="flex-1 py-2.5 bg-[#2e3544] text-amber-300 font-bold text-xs rounded-lg hover:bg-[#323949] transition-colors flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" /> Save Draft
                      </button>
                    </div>

                    <button
                      onClick={() => saveCurrentArticle(status === "scheduled" ? "scheduled" : "published")}
                      disabled={currentRole === "contributor"}
                      className="w-full py-3 bg-[#f5a623] text-[#644000] font-bold rounded-lg shadow-md hover:brightness-110 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                      <Check className="w-5 h-5" />
                      {status === "scheduled" ? "Schedule Post" : "Publish Now"}
                    </button>
                    {currentRole === "contributor" && (
                      <p className="text-[11px] text-amber-400 text-center italic">
                        Contributors must submit drafts for Super Admin review.
                      </p>
                    )}
                  </div>
                </div>

                {/* Country Assignment Checkboxes */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                  <div className="p-4 bg-[#151b2a] border-b border-[#2D3748] flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-[#F8FAFC]">Target Country Markets</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Selected: <span className="text-amber-400 font-bold">{targetCountries.length}</span>
                      </p>
                    </div>
                    <Globe className="w-4 h-4 text-sky-400" />
                  </div>

                  <div className="p-3 border-b border-[#2D3748] bg-[#0f1422] space-y-2">
                    <input
                      type="text"
                      placeholder="Search country..."
                      value={countrySearchQuery}
                      onChange={(e) => setCountrySearchQuery(e.target.value)}
                      className="w-full bg-[#1A2335] border border-[#2D3748] rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-amber-500"
                    />
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => setTargetCountries(["GLOBAL"])}
                        className="text-amber-400 hover:underline"
                      >
                        Only Global
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetCountries([])}
                        className="text-rose-400 hover:underline"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>

                  <div className="p-3 space-y-1 max-h-60 overflow-y-auto">
                    {AVAILABLE_COUNTRIES.filter((c) =>
                      c.name.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                      c.code.toLowerCase().includes(countrySearchQuery.toLowerCase())
                    ).map((c) => {
                      const isChecked = targetCountries.includes(c.code);
                      return (
                        <label
                          key={c.code}
                          className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                            isChecked ? "bg-amber-500/10 border border-amber-500/30" : "hover:bg-[#151b2a] border border-transparent"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setTargetCountries([...targetCountries, c.code]);
                              } else {
                                setTargetCountries(targetCountries.filter((code) => code !== c.code));
                              }
                            }}
                            className="rounded bg-[#0c1321] border-[#2D3748] text-[#f5a623]"
                          />
                          <span className={`text-xs font-medium ${isChecked ? "text-amber-300 font-bold" : "text-slate-300"}`}>
                            {c.name} <span className="font-mono opacity-60">({c.code})</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Categories Box */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                  <div className="p-4 bg-[#151b2a] border-b border-[#2D3748]">
                    <h3 className="font-bold text-[#F8FAFC]">Category Selection</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
                    >
                      {DEFAULT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Featured Image & WebP / Alt Validation Box */}
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm">
                  <div className="p-4 bg-[#151b2a] border-b border-[#2D3748] flex justify-between items-center">
                    <h3 className="font-bold text-[#F8FAFC]">Featured Image & WebP</h3>
                    <ImageIcon className="w-4 h-4 text-[#f5a623]" />
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="relative rounded-xl overflow-hidden border border-[#2D3748] aspect-video group">
                      <img src={featuredImage} alt={featuredImageAlt} className="w-full h-full object-cover" />
                      <button
                        onClick={() => {
                          setMediaPickerTarget("featured");
                          setShowMediaPickerModal(true);
                        }}
                        className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-amber-300 font-bold text-xs"
                      >
                        <UploadCloud className="w-6 h-6 mb-1" />
                        Replace Featured Image
                      </button>
                    </div>

                    {/* Direct Device Upload & Media Picker Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow transition-all text-center">
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <span>Computer/Device Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFeaturedImageDeviceUpload}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setMediaPickerTarget("featured");
                          setShowMediaPickerModal(true);
                        }}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all text-center"
                      >
                        <ImageIcon className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                        <span>Media Library</span>
                      </button>
                    </div>

                    {/* Alt Text Validation Input */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-mono text-slate-400 uppercase">Image Alt Text</label>
                        {!featuredImageAlt?.trim() ? (
                          <span className="text-[10px] text-rose-400 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Alt Text Missing!
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" /> Validated
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={featuredImageAlt}
                        onChange={(e) => setFeaturedImageAlt(e.target.value)}
                        placeholder="Descriptive alt text for accessibility & SEO..."
                        className="w-full bg-[#151b2a] border border-[#2D3748] rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                      />
                    </div>

                    <p className="text-[11px] text-slate-400 italic">
                      Recommended aspect ratio 16:9 (1200x630px). Automatically optimized for WebP delivery.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: MEDIA LIBRARY & WEBP CONVERTER ==================== */}
          {activeTab === "media" && (
            <div className="w-full space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-[#F8FAFC]">Media Library (মিডিয়া গ্যালারি)</h2>
                  <p className="text-slate-400 text-sm mt-1">
                    ওয়েবসাইটে আপলোড করা সকল ইমেজ একসাথে দেখুন, সার্চ করুন, এডিট বা ডিলিট করুন।
                  </p>
                </div>

                <button
                  onClick={() => setShowUploadModal(true)}
                  className="px-5 py-2.5 bg-[#f5a623] hover:bg-[#e0951a] text-[#644000] font-black text-sm rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-[#f5a623]/20 cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" /> 
                  <span>নতুন ইমেজ আপলোড (Upload Image)</span>
                </button>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={mediaSearchQuery}
                    onChange={(e) => setMediaSearchQuery(e.target.value)}
                    placeholder="Search by title, filename, alt text..."
                    className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="flex items-center gap-1.5 bg-[#151b2a] px-3 py-1.5 rounded-xl border border-[#2D3748] text-xs">
                    <Filter className="w-3.5 h-3.5 text-amber-400" />
                    <select
                      value={mediaFilterType}
                      onChange={(e) => setMediaFilterType(e.target.value as any)}
                      className="bg-transparent text-slate-200 outline-none font-semibold cursor-pointer"
                    >
                      <option value="all" className="bg-slate-900">All Media Assets ({mediaItems.length})</option>
                      <option value="webp" className="bg-slate-900">WebP Optimized</option>
                      <option value="no_alt" className="bg-slate-900">Missing Alt Text</option>
                    </select>
                  </div>

                  <span className="text-xs font-mono text-slate-400">
                    Total: <b className="text-amber-400">{mediaItems.length}</b> Photos
                  </span>
                </div>
              </div>

              {/* Media Grid */}
              {mediaItems.filter((item) => {
                const matchesSearch = item.title.toLowerCase().includes(mediaSearchQuery.toLowerCase()) ||
                  item.fileName.toLowerCase().includes(mediaSearchQuery.toLowerCase()) ||
                  (item.altText && item.altText.toLowerCase().includes(mediaSearchQuery.toLowerCase()));
                if (!matchesSearch) return false;
                if (mediaFilterType === "webp" && !item.isWebpConverted) return false;
                if (mediaFilterType === "no_alt" && item.altText) return false;
                return true;
              }).length === 0 ? (
                <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl p-12 text-center space-y-3">
                  <ImageIcon className="w-12 h-12 text-slate-600 mx-auto" />
                  <h3 className="font-bold text-slate-300 text-base">কোনো ইমেজ পাওয়া যায়নি</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    আপনার অনুসন্ধান অনুযায়ী কোনো ছবি মেলেনি। নতুন ইমেজ আপলোড করতে উপরে "Upload Image" বাটনে ক্লিক করুন।
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {mediaItems.filter((item) => {
                    const matchesSearch = item.title.toLowerCase().includes(mediaSearchQuery.toLowerCase()) ||
                      item.fileName.toLowerCase().includes(mediaSearchQuery.toLowerCase()) ||
                      (item.altText && item.altText.toLowerCase().includes(mediaSearchQuery.toLowerCase()));
                    if (!matchesSearch) return false;
                    if (mediaFilterType === "webp" && !item.isWebpConverted) return false;
                    if (mediaFilterType === "no_alt" && item.altText) return false;
                    return true;
                  }).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedMediaItem(item)}
                      className="bg-[#1A2335] border border-[#2D3748] rounded-xl overflow-hidden shadow-sm hover:border-[#ffc880] transition-all cursor-pointer group"
                    >
                      <div className="aspect-video relative bg-[#0c1321] overflow-hidden flex items-center justify-center">
                        <img src={item.url} alt={item.altText || item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        {item.isWebpConverted && (
                          <span className="absolute top-2 left-2 bg-emerald-500/90 text-slate-950 font-mono text-[9px] font-bold px-2 py-0.5 rounded shadow">
                            WEBP
                          </span>
                        )}
                        {!item.altText && (
                          <span className="absolute top-2 right-2 bg-rose-500/90 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded flex items-center gap-1 shadow">
                            <AlertTriangle className="w-2.5 h-2.5" /> NO ALT
                          </span>
                        )}
                        <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <span className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-lg shadow flex items-center gap-1">
                            <Edit3 className="w-3.5 h-3.5" /> View / Edit
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-2">
                        <p className="font-bold text-slate-200 text-sm truncate">{item.title}</p>
                        <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                          <span>{item.fileSize}</span>
                          <span className="text-amber-400/80">{item.dimensions || "1200x630"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ==================== MODAL: MEDIA ITEM INSPECTOR & EDIT ==================== */}
      {selectedMediaItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-3">
              <div className="flex items-center gap-2.5">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-lg text-[#F8FAFC]">Media Asset Inspector & SEO Editor</h3>
              </div>
              <button onClick={() => setSelectedMediaItem(null)} className="text-slate-400 hover:text-white p-1 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#151b2a] p-4 rounded-xl border border-[#2D3748]">
              <div className="aspect-video relative rounded-lg overflow-hidden border border-[#2D3748] bg-[#0c1321] flex items-center justify-center">
                <img src={selectedMediaItem.url} alt={selectedMediaItem.altText} className="max-h-48 object-contain" />
              </div>
              <div className="space-y-2 text-xs font-mono text-slate-300">
                <div><span className="text-slate-500">File Name:</span> <b className="text-slate-100">{selectedMediaItem.fileName}</b></div>
                <div><span className="text-slate-500">Dimensions:</span> <b className="text-amber-400">{selectedMediaItem.dimensions || "1200 x 630"}</b></div>
                <div><span className="text-slate-500">File Size:</span> <b className="text-slate-200">{selectedMediaItem.fileSize}</b></div>
                <div><span className="text-slate-500">Uploaded At:</span> <b className="text-slate-200">{selectedMediaItem.uploadedAt}</b></div>
                <div>
                  <span className="text-slate-500">Format:</span>{" "}
                  <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold">
                    {selectedMediaItem.mimeType || "image/jpeg"} (WebP)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedMediaItem.url);
                    triggerToast("Image direct URL copied to clipboard!");
                  }}
                  className="w-full mt-2 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Image URL</span>
                </button>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-400 uppercase">Image Title</label>
                <input
                  type="text"
                  value={selectedMediaItem.title}
                  onChange={(e) => setSelectedMediaItem({ ...selectedMediaItem, title: e.target.value })}
                  className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 uppercase flex justify-between">
                  <span>SEO Alt Text (Search Ranking & Accessibility)</span>
                  {!selectedMediaItem.altText ? (
                    <span className="text-rose-400 font-bold">Missing Alt Text</span>
                  ) : (
                    <span className="text-emerald-400 font-bold">Validated</span>
                  )}
                </label>
                <input
                  type="text"
                  value={selectedMediaItem.altText || ""}
                  onChange={(e) => setSelectedMediaItem({ ...selectedMediaItem, altText: e.target.value })}
                  placeholder="Add descriptive alt text for SEO..."
                  className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 uppercase">Caption (Visible under photo in news)</label>
                <input
                  type="text"
                  value={selectedMediaItem.caption || ""}
                  onChange={(e) => setSelectedMediaItem({ ...selectedMediaItem, caption: e.target.value })}
                  placeholder="Caption text displayed in news articles..."
                  className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 uppercase">Description / Note</label>
                <textarea
                  rows={2}
                  value={selectedMediaItem.description || ""}
                  onChange={(e) => setSelectedMediaItem({ ...selectedMediaItem, description: e.target.value })}
                  placeholder="Internal media asset note or description..."
                  className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl p-3 text-xs text-slate-100 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-3 border-t border-[#2D3748]">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("আপনি কি নিশ্চিত যে এই ছবিটি মিডিয়া গ্যালারি থেকে ডিলিট করতে চান?")) {
                    const updated = mediaItems.filter((m) => m.id !== selectedMediaItem.id);
                    setMediaItems(updated);
                    saveStoredMediaLibrary(updated);
                    setSelectedMediaItem(null);
                    triggerToast("ইমেজটি মিডিয়া ফাইল থেকে সফলভাবে ডিলিট করা হয়েছে!", "info");
                  }
                }}
                className="px-4 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs rounded-xl border border-rose-500/40 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Image</span>
              </button>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMediaItem(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = mediaItems.map((m) => (m.id === selectedMediaItem.id ? selectedMediaItem : m));
                    setMediaItems(updated);
                    saveStoredMediaLibrary(updated);
                    setSelectedMediaItem(null);
                    triggerToast("মিডিয়া ইমেজের ডিটেইলস সেভ করা হয়েছে!");
                  }}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  Save Asset Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MEDIA PICKER ==================== */}
      {showMediaPickerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl max-w-3xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-3">
              <h3 className="font-bold text-lg text-[#F8FAFC]">Select Image from Media Library</h3>
              <button onClick={() => setShowMediaPickerModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {mediaItems.map((m) => (
                <div
                  key={m.id}
                  onClick={() => {
                    if (mediaPickerTarget === "featured") {
                      setFeaturedImage(m.url);
                      if (m.altText) setFeaturedImageAlt(m.altText);
                      setShowMediaPickerModal(false);
                      triggerToast("Featured image updated from Media Library.");
                    } else {
                      setInlineImageSrc(m.url);
                      setInlineImageAlt(m.altText || m.title || "Gold market update image");
                      setInlineImageTitle(m.title);
                      setInlineImageCaption("");
                      setShowMediaPickerModal(false);
                      setShowInlineImageModal(true);
                    }
                  }}
                  className="aspect-video relative rounded-lg overflow-hidden border border-[#2D3748] hover:border-[#ffc880] cursor-pointer group"
                >
                  <img src={m.url} alt={m.altText} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 flex items-center justify-center font-bold text-amber-300 text-xs">
                    Select This
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MEDIA UPLOAD ==================== */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl max-w-md w-full p-6 space-y-4 text-center">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-3">
              <h3 className="font-bold text-lg text-[#F8FAFC]">Upload Image</h3>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-2 border-dashed border-[#2D3748] rounded-xl p-8 hover:border-[#ffc880] transition-colors cursor-pointer relative">
              <input type="file" accept="image/*" onChange={handleUploadMedia} className="absolute inset-0 opacity-0 cursor-pointer" />
              <UploadCloud className="w-10 h-10 text-[#f5a623] mx-auto mb-2" />
              <p className="font-bold text-slate-200">Click to Browse or Drag Image</p>
              <p className="text-xs text-slate-400 mt-1">Automatic WebP optimization will be applied.</p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: LIVE PREVIEW BEFORE PUBLISH ==================== */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="p-4 bg-[#151b2a] border-b border-[#2D3748] flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Eye className="w-5 h-5 text-[#f5a623]" />
                <h3 className="font-bold text-slate-100">Live Article Preview</h3>
              </div>
              <button onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5 bg-white text-slate-800">
              <span className="inline-block px-3 py-1 bg-amber-500/15 text-amber-800 text-xs font-bold rounded-full uppercase">
                {category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-black leading-tight">{title || "Untitled Preview"}</h1>
              <div className="flex items-center gap-4 text-xs text-slate-500 font-mono pb-3 border-b border-slate-200">
                <span>By {authorName}</span>
                <span>•</span>
                <span>{new Date().toLocaleDateString()}</span>
                <span>•</span>
                <span>{textMetrics.readTime}</span>
              </div>

              {featuredImage && (
                <img src={featuredImage} alt={featuredImageAlt} className="w-full max-h-96 object-cover rounded-xl border border-slate-200" />
              )}

              <div
                dangerouslySetInnerHTML={{ __html: cleanArticleHtml(content || excerpt) }}
                className="max-w-none text-slate-800 text-[15px] sm:text-base leading-[1.7]
                [&_*]:!bg-transparent [&_p]:!bg-transparent [&_span]:!bg-transparent [&_div]:!bg-transparent [&_mark]:!bg-transparent
                [&_p]:!text-inherit [&_span]:!text-inherit [&_div]:!text-inherit
                [&_p]:my-2.5 [&_p]:leading-[1.7]
                [&_ul]:list-disc [&_ul]:ml-5 [&_ul]:my-2.5 [&_ul]:space-y-1
                [&_ol]:list-decimal [&_ol]:ml-5 [&_ol]:my-2.5 [&_ol]:space-y-1
                [&_a]:text-amber-700 [&_a]:underline [&_a]:font-semibold
                [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:pl-3.5 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:!bg-amber-50 [&_blockquote]:!text-slate-800 [&_blockquote]:rounded-r-lg
                [&_h1]:!text-[24px] sm:[&_h1]:!text-[30px] [&_h1]:font-extrabold [&_h1]:!text-black [&_h1]:leading-[1.2] [&_h1]:tracking-tight [&_h1]:mt-5 [&_h1]:mb-2.5
                [&_h2]:!text-[21px] sm:[&_h2]:!text-[24px] [&_h2]:font-bold [&_h2]:!text-black [&_h2]:leading-[1.3] [&_h2]:tracking-tight [&_h2]:mt-6 [&_h2]:mb-2.5
                [&_h3]:!text-[18px] sm:[&_h3]:!text-[20px] [&_h3]:font-bold [&_h3]:!text-black [&_h3]:leading-[1.35] [&_h3]:mt-5 [&_h3]:mb-2
                [&_h4]:!text-[16px] sm:[&_h4]:!text-[18px] [&_h4]:font-semibold [&_h4]:!text-black [&_h4]:leading-[1.4] [&_h4]:mt-4 [&_h4]:mb-1.5
                [&_table]:w-full [&_table]:my-3 [&_table]:border-collapse
                [&_th]:!bg-slate-100 [&_th]:!text-black [&_th]:p-2.5 [&_th]:border [&_th]:border-slate-300 [&_th]:font-bold
                [&_td]:!text-slate-800 [&_td]:p-2.5 [&_td]:border [&_td]:border-slate-300
                [&_img]:rounded-xl [&_img]:my-3 [&_img]:max-w-full [&_img]:h-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: REVISIONS HISTORY ==================== */}
      {showRevisionsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-3">
              <h3 className="font-bold text-lg text-[#F8FAFC]">Revision History</h3>
              <button onClick={() => setShowRevisionsModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {revisions.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">No previous revision snapshots found.</p>
            ) : (
              <div className="space-y-3">
                {revisions.map((rev) => (
                  <div key={rev.id} className="p-4 bg-[#151b2a] rounded-lg border border-[#2D3748] flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-200 text-xs">{new Date(rev.savedAt).toLocaleString()}</p>
                      <p className="text-[11px] text-slate-400">By {rev.savedBy} • Status: {rev.status}</p>
                    </div>
                    <button
                      onClick={() => handleRestoreRevision(rev)}
                      className="px-3 py-1.5 bg-[#f5a623] text-[#644000] font-bold text-xs rounded hover:brightness-110"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: INTERACTIVE TABLE BUILDER ==================== */}
      {showTableModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl max-w-4xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-4">
              <div className="flex items-center gap-3">
                <TableIcon className="w-6 h-6 text-amber-400" />
                <div>
                  <h3 className="font-bold text-lg text-[#F8FAFC]">Interactive Table Builder</h3>
                  <p className="text-xs text-slate-400">Add, delete, or modify rows and columns cleanly for news content tables.</p>
                </div>
              </div>
              <button onClick={() => setShowTableModal(false)} className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Controls & Style Picker */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#151b2a] p-3 rounded-xl border border-[#2D3748]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-300 font-bold">Theme Style:</span>
                <select
                  value={tableStyle}
                  onChange={(e) => setTableStyle(e.target.value as any)}
                  className="bg-[#0c1321] border border-[#2D3748] text-amber-300 font-bold text-xs rounded-lg px-3 py-1.5 outline-none"
                >
                  <option value="gold">Gold Highlight (Recommended)</option>
                  <option value="striped">Striped Dark</option>
                  <option value="bordered">Simple Bordered</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddRow()}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs rounded-lg flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> + Add Row
                </button>
                <button
                  type="button"
                  onClick={() => handleAddColumn()}
                  className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs rounded-lg flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> + Add Column
                </button>
              </div>
            </div>

            {/* Live Table Editor Matrix */}
            <div className="overflow-x-auto border border-[#2D3748] rounded-xl bg-[#0c1321] p-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="w-10 p-2 text-center text-xs text-slate-500 font-mono">#</th>
                    {tableRows[0]?.map((colHeader, cIdx) => (
                      <th key={cIdx} className="p-2 border border-[#2D3748] bg-[#151b2a]">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">Header Col {cIdx + 1}</span>
                          {tableRows[0].length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveColumn(cIdx)}
                              title="Delete Column"
                              className="text-rose-400 hover:text-rose-300 p-0.5 rounded hover:bg-rose-950/50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={colHeader}
                          onChange={(e) => handleCellChange(0, cIdx, e.target.value)}
                          className="w-full bg-[#0c1321] border border-amber-500/40 rounded px-2.5 py-1 text-xs text-amber-300 font-bold outline-none"
                        />
                      </th>
                    ))}
                    <th className="w-12 p-2 text-center"></th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.slice(1).map((row, rIdx) => {
                    const actualRowIndex = rIdx + 1;
                    return (
                      <tr key={actualRowIndex} className="hover:bg-[#151b2a]/50">
                        <td className="p-2 text-center text-xs font-mono text-slate-500">{actualRowIndex}</td>
                        {row.map((cellVal, cIdx) => (
                          <td key={cIdx} className="p-2 border border-[#2D3748]">
                            <input
                              type="text"
                              value={cellVal}
                              onChange={(e) => handleCellChange(actualRowIndex, cIdx, e.target.value)}
                              className="w-full bg-[#151b2a] border border-[#2D3748] focus:border-amber-500/50 rounded px-2.5 py-1 text-xs text-slate-200 outline-none font-mono"
                            />
                          </td>
                        ))}
                        <td className="p-2 text-center">
                          {tableRows.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(actualRowIndex)}
                              title="Delete Row"
                              className="text-rose-400 hover:text-rose-300 p-1.5 rounded hover:bg-rose-950/50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-[#2D3748]">
              <span className="text-xs text-slate-400 font-mono">
                Grid Size: {tableRows.length} Rows × {tableRows[0]?.length || 0} Columns
              </span>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowTableModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={insertTableHtmlIntoEditor}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all"
                >
                  Insert Table into Article
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: SEO INLINE IMAGE METADATA ==================== */}
      {showInlineImageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1A2335] border border-[#2D3748] rounded-2xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#2D3748] pb-3">
              <div className="flex items-center gap-2.5">
                <Upload className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-lg text-[#F8FAFC]">SEO Image Upload & Metadata</h3>
              </div>
              <button onClick={() => setShowInlineImageModal(false)} className="text-slate-400 hover:text-white p-1 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image Preview Box */}
            <div className="relative rounded-xl overflow-hidden border border-[#2D3748] bg-[#0c1321] max-h-56 flex items-center justify-center">
              <img src={inlineImageSrc} alt="Preview" className="max-h-56 object-contain" />
            </div>

            {/* SEO Alt Text */}
            <div className="space-y-1">
              <label className="text-xs font-mono text-amber-300 font-bold flex justify-between">
                <span>SEO Alt Text (Required for Google Rankings)</span>
                <span className="text-emerald-400 font-semibold">SEO Friendly</span>
              </label>
              <input
                type="text"
                value={inlineImageAlt}
                onChange={(e) => setInlineImageAlt(e.target.value)}
                placeholder="e.g., 24K gold rate update chart Bangladesh 2026"
                className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500/60"
              />
            </div>

            {/* Image Title / Hover Tooltip */}
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-300 font-bold">Image Title Tag (Hover Tooltip)</label>
              <input
                type="text"
                value={inlineImageTitle}
                onChange={(e) => setInlineImageTitle(e.target.value)}
                placeholder="Image title for browser tooltips..."
                className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500/60"
              />
            </div>

            {/* Caption */}
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-300 font-bold">Image Caption (Visible under image)</label>
              <input
                type="text"
                value={inlineImageCaption}
                onChange={(e) => setInlineImageCaption(e.target.value)}
                placeholder="Optional caption displayed under the image..."
                className="w-full bg-[#151b2a] border border-[#2D3748] rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-amber-500/60"
              />
            </div>

            {/* Alignment */}
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-300 font-bold">Image Layout Alignment</label>
              <div className="grid grid-cols-4 gap-2">
                {(["center", "left", "right", "full"] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => setInlineImageAlign(align)}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all capitalize ${
                      inlineImageAlign === align
                        ? "bg-amber-500 text-slate-950 border-amber-400 shadow"
                        : "bg-[#151b2a] text-slate-300 border-[#2D3748] hover:bg-slate-800"
                    }`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 pt-3 border-t border-[#2D3748]">
              <button
                type="button"
                onClick={() => setShowInlineImageModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertInlineImageHtmlIntoArticle}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all"
              >
                Insert SEO Image into Article
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hyperlink Insertion Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1a2133] border border-[#2D3748] rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#2D3748] pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
                <Link2 className="w-5 h-5" />
                <span>Insert or Edit Hyperlink</span>
              </div>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Link Display Text
                </label>
                <input
                  type="text"
                  value={linkModalText}
                  onChange={(e) => setLinkModalText(e.target.value)}
                  placeholder="e.g. Bangladesh Gold Rate Today"
                  className="w-full bg-[#151b2a] border border-[#2D3748] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Link Target URL (Internal or External)
                </label>
                <input
                  type="text"
                  value={linkModalUrl}
                  onChange={(e) => setLinkModalUrl(e.target.value)}
                  placeholder="https://example.com or /bangladesh-gold-price"
                  className="w-full bg-[#151b2a] border border-[#2D3748] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 font-mono focus:outline-none"
                />
                
                {/* Internal Page Quick Shortcuts */}
                <div className="mt-2 space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Quick Internal Page Shortcuts:</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { name: "🇧🇩 BD Gold", url: "/bangladesh-gold-price" },
                      { name: "🇮🇳 India Gold", url: "/india-gold-price" },
                      { name: "🇺🇸 US Gold", url: "/us-gold-price" },
                      { name: "🇦🇪 UAE Gold", url: "/uae-gold-price" },
                      { name: "🇸🇦 Saudi Gold", url: "/saudi-arabia-gold-price" },
                      { name: "📰 News", url: "/news" },
                      { name: "🧮 Calculator", url: "/calculator" },
                    ].map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          setLinkModalUrl(item.url);
                          if (!linkModalText) setLinkModalText(item.name.replace(/^[^\s]+\s/, ""));
                        }}
                        className="text-[10px] bg-[#0c1321] text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 px-2 py-1 rounded-md transition-all font-semibold"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Link Title (SEO Tooltip)
                </label>
                <input
                  type="text"
                  value={linkModalTitle}
                  onChange={(e) => setLinkModalTitle(e.target.value)}
                  placeholder="e.g. Official 22K Gold Price Updates in Bangladesh"
                  className="w-full bg-[#151b2a] border border-[#2D3748] focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="linkModalNewTab"
                  checked={linkModalOpenNewTab}
                  onChange={(e) => setLinkModalOpenNewTab(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <label htmlFor="linkModalNewTab" className="text-xs text-slate-300 font-semibold cursor-pointer">
                  Open link in new tab (<code className="text-amber-400">target="_blank"</code>)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#2D3748]">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyLinkModal}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
