import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useSystemNotification } from './SystemNotificationContext';

const POSTS_KEY = 'yggdrasil_forum_posts';
const PENDING_KEY = 'yggdrasil_forum_pending';
const REPORTS_KEY = 'yggdrasil_forum_reports';
const SYNC_EVENT = 'forum_updated';

const ForumContext = createContext();

export const useForum = () => useContext(ForumContext);

const initialPosts = [
  {
    id: 1,
    author: 'Nguyễn Văn Nông',
    avatar: 'N',
    time: '2 giờ trước',
    createdAt: Date.now() - 2 * 60 * 60 * 1000,
    content: 'Chào bà con, mùa này sầu riêng nhà tôi đang ra hoa nhưng rụng nhiều quá, không biết dùng loại phân bón lá nào hay chế phẩm gì để chống rụng trái non hiệu quả ạ? Nhờ bà con và admin tư vấn giúp. Cảm ơn nhiều!',
    likes: 24,
    likedBy: [],
    comments: [
      { id: 1, author: 'Admin Yggdrasil', content: 'Chào bạn, bạn có thể tham khảo phân bón vi lượng Bo của shop để chống rụng nhé!', likes: 0, likedBy: [], createdAt: Date.now() - 90 * 60 * 1000 }
    ]
  },
  {
    id: 2,
    author: 'Trần Thị Lý',
    avatar: 'T',
    time: '5 giờ trước',
    createdAt: Date.now() - 5 * 60 * 60 * 1000,
    content: 'Tuyệt vời quá! Vừa dùng thử bộ chế phẩm sinh học Trichoderma của Yggdrasil cho vườn tiêu. Cây xanh tốt hẳn, rễ bung mạnh. Sẽ tiếp tục ủng hộ shop lâu dài.',
    image: '/banner.png',
    likes: 156,
    likedBy: [],
    comments: []
  }
];

const initialPending = [
  {
    id: 3,
    author: 'Lê Văn C',
    avatar: 'C',
    time: '10 phút trước',
    createdAt: Date.now() - 10 * 60 * 1000,
    content: 'Phân gà ủ vi sinh dùng cho cây mai được không shop?',
    likes: 0,
    likedBy: [],
    comments: []
  }
];

const readFromStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveToStorage = (key, data, limit = 50) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch (error) {
    console.warn(`LocalStorage quota exceeded for ${key}. Saving limited data.`, error);
    if (Array.isArray(data) && data.length > limit) {
      try {
        localStorage.setItem(key, JSON.stringify(data.slice(0, limit)));
        window.dispatchEvent(new Event(SYNC_EVENT));
      } catch (e) {
        console.error(`Still failing to save ${key}.`, e);
      }
    }
  }
};

const makeSnippet = (text, maxLen = 70) => {
  if (!text) return '';
  const clean = text.trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) + '...' : clean;
};

const isSamePerson = (a, b) => {
  if (!a || !b) return false;
  const aId = a.authorId || a.id;
  const bId = b.authorId || b.id;
  if (aId && bId && aId === bId) return true;

  const aEmail = a.authorEmail || a.email;
  const bEmail = b.authorEmail || b.email;
  if (aEmail && bEmail && aEmail.toLowerCase() === bEmail.toLowerCase()) return true;

  const aName = a.author || a.name;
  const bName = b.author || b.name;
  if (!aId && !bId && !aEmail && !bEmail && aName && bName && aName.toLowerCase() === bName.toLowerCase()) {
    return true;
  }
  if (aName && bName && aName.toLowerCase() === bName.toLowerCase() && (!aId || !bId)) {
    return true;
  }
  return false;
};

const buildRecipientTarget = (target) => {
  if (!target) return null;
  const recipientId = target.authorId || target.id || null;
  const recipientEmail = target.authorEmail || target.email || null;
  const recipientName = !recipientId && !recipientEmail ? (target.author || target.name || null) : null;
  if (!recipientId && !recipientEmail && !recipientName) return null;
  return { recipientId, recipientEmail, recipientName };
};

export const ForumProvider = ({ children }) => {
  const { addNotification } = useSystemNotification();

  const [posts, setPosts] = useState(() => readFromStorage(POSTS_KEY, initialPosts));
  const [pendingPosts, setPendingPosts] = useState(() => readFromStorage(PENDING_KEY, initialPending));
  const [reports, setReports] = useState(() => readFromStorage(REPORTS_KEY, []));

  // Ensure initial storage exists on first run
  useEffect(() => {
    if (!localStorage.getItem(POSTS_KEY)) {
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    }
    if (!localStorage.getItem(PENDING_KEY)) {
      localStorage.setItem(PENDING_KEY, JSON.stringify(pendingPosts));
    }
  }, []);

  // Cross-tab & same-tab sync
  useEffect(() => {
    const syncForum = (e) => {
      if (e.type === SYNC_EVENT || e.key === POSTS_KEY) {
        setPosts(readFromStorage(POSTS_KEY, initialPosts));
      }
      if (e.type === SYNC_EVENT || e.key === PENDING_KEY) {
        setPendingPosts(readFromStorage(PENDING_KEY, initialPending));
      }
      if (e.type === SYNC_EVENT || e.key === REPORTS_KEY) {
        setReports(readFromStorage(REPORTS_KEY, []));
      }
    };
    window.addEventListener('storage', syncForum);
    window.addEventListener(SYNC_EVENT, syncForum);
    return () => {
      window.removeEventListener('storage', syncForum);
      window.removeEventListener(SYNC_EVENT, syncForum);
    };
  }, []);

  const addPendingPost = useCallback((post) => {
    const latestPending = readFromStorage(PENDING_KEY, initialPending);
    const newPost = {
      ...post,
      id: Date.now(),
      createdAt: Date.now(),
      likes: 0,
      likedBy: [],
      comments: []
    };
    const nextPending = [newPost, ...latestPending];
    saveToStorage(PENDING_KEY, nextPending);
    setPendingPosts(nextPending);

    // Thông báo cho Staff có bài viết mới chờ duyệt
    addNotification({
      type: 'forum_post',
      title: 'Bài viết diễn đàn mới chờ duyệt',
      content: `${newPost.author || 'Thành viên'} vừa gửi bài viết: "${makeSnippet(newPost.title || newPost.content)}"`,
      url: '/staff/forum/posts',
      recipientRole: 'Staff',
      author: newPost.author || 'Thành viên',
      isSystemAuto: true,
      meta: { postId: newPost.id }
    });
  }, [addNotification]);

  const approvePost = useCallback((id) => {
    const latestPending = readFromStorage(PENDING_KEY, initialPending);
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const post = latestPending.find(p => p.id === id);
    if (!post) return;

    const approvedPost = { ...post, time: 'Vừa xong', createdAt: Date.now() };
    const nextPosts = [approvedPost, ...latestPosts];
    const nextPending = latestPending.filter(p => p.id !== id);
    saveToStorage(POSTS_KEY, nextPosts);
    saveToStorage(PENDING_KEY, nextPending);
    setPosts(nextPosts);
    setPendingPosts(nextPending);

    const target = buildRecipientTarget(post);
    if (target) {
      addNotification({
        type: 'forum_post',
        title: 'Bài viết của bạn đã được duyệt',
        content: `Bài viết "${makeSnippet(post.title || post.content)}" đã được hiển thị công khai trên diễn đàn.`,
        url: `/forum?postId=${post.id}`,
        ...target,
        author: 'Yggdrasil',
        isSystemAuto: true,
        meta: { postId: post.id }
      });
    }
  }, [addNotification]);

  const rejectPost = useCallback((id) => {
    const latestPending = readFromStorage(PENDING_KEY, initialPending);
    const post = latestPending.find(p => p.id === id);
    const nextPending = latestPending.filter(p => p.id !== id);
    saveToStorage(PENDING_KEY, nextPending);
    setPendingPosts(nextPending);

    const target = buildRecipientTarget(post);
    if (target) {
      addNotification({
        type: 'forum_post',
        title: 'Bài viết của bạn không được duyệt',
        content: `Bài viết "${makeSnippet(post.title || post.content)}" không đạt tiêu chuẩn kiểm duyệt.`,
        url: '/forum',
        ...target,
        author: 'Yggdrasil',
        isSystemAuto: true,
        meta: { postId: post.id }
      });
    }
  }, [addNotification]);

  const addComment = useCallback((postId, comment) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const targetPost = latestPosts.find(p => p.id === postId);
    if (!targetPost) return;

    const newComment = {
      id: Date.now(),
      createdAt: Date.now(),
      likes: 0,
      likedBy: [],
      isHidden: false,
      ...comment
    };

    const nextPosts = latestPosts.map(p => {
      if (p.id === postId) {
        return { ...p, comments: [...(p.comments || []), newComment] };
      }
      return p;
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);

    const actor = {
      id: newComment.authorId,
      email: newComment.authorEmail,
      name: newComment.author
    };

    // 1. Nếu là reply một bình luận -> thông báo cho chủ bình luận đó
    if (newComment.replyTo && !isSamePerson(newComment.replyTo, actor)) {
      const replyTarget = buildRecipientTarget(newComment.replyTo);
      if (replyTarget) {
        addNotification({
          type: 'forum_reply',
          title: `${newComment.author} đã phản hồi bình luận của bạn`,
          content: `"${makeSnippet(newComment.content)}"`,
          url: `/forum?postId=${postId}`,
          ...replyTarget,
          author: newComment.author,
          isSystemAuto: true,
          meta: { postId, commentId: newComment.id }
        });
      }
    }

    // 2. Thông báo cho chủ bài viết (tránh gửi trùng nếu chủ bài viết chính là người được reply hoặc chính là người bình luận)
    const alreadyNotifiedAsReplyTarget = newComment.replyTo && isSamePerson(targetPost, newComment.replyTo);
    if (!isSamePerson(targetPost, actor) && !alreadyNotifiedAsReplyTarget) {
      const postTarget = buildRecipientTarget(targetPost);
      if (postTarget) {
        addNotification({
          type: 'forum_reply',
          title: `${newComment.author} đã bình luận bài viết của bạn`,
          content: `"${makeSnippet(newComment.content)}"`,
          url: `/forum?postId=${postId}`,
          ...postTarget,
          author: newComment.author,
          isSystemAuto: true,
          meta: { postId, commentId: newComment.id }
        });
      }
    }
  }, [addNotification]);

  const deleteComment = useCallback((postId, commentId) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const nextPosts = latestPosts.map(p => {
      if (p.id === postId) {
        return { ...p, comments: (p.comments || []).filter(c => c.id !== commentId) };
      }
      return p;
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);

    const latestReports = readFromStorage(REPORTS_KEY, []);
    const nextReports = latestReports.filter(
      r => !(r.type === 'comment' && (r.targetId === commentId || r.targetId?.commentId === commentId))
    );
    saveToStorage(REPORTS_KEY, nextReports);
    setReports(nextReports);
  }, []);

  const editComment = useCallback((postId, commentId, updatedContent) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const nextPosts = latestPosts.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: (p.comments || []).map(c => (c.id === commentId ? { ...c, content: updatedContent } : c))
        };
      }
      return p;
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);
  }, []);

  const toggleHideComment = useCallback((postId, commentId) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const nextPosts = latestPosts.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: (p.comments || []).map(c => (c.id === commentId ? { ...c, isHidden: !c.isHidden } : c))
        };
      }
      return p;
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);
  }, []);

  const toggleLike = useCallback((postId, userOrId) => {
    const actor = typeof userOrId === 'object' && userOrId !== null
      ? userOrId
      : { id: userOrId, name: 'Một thành viên' };
    const userId = actor.id;
    if (!userId) return;

    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const targetPost = latestPosts.find(p => p.id === postId);
    if (!targetPost) return;

    const likedByList = Array.isArray(targetPost.likedBy) ? targetPost.likedBy : [];
    const hasLiked = likedByList.includes(userId);

    const nextPosts = latestPosts.map(p => {
      if (p.id === postId) {
        const list = Array.isArray(p.likedBy) ? p.likedBy : [];
        return {
          ...p,
          likedBy: hasLiked ? list.filter(id => id !== userId) : [...list, userId],
          likes: hasLiked ? Math.max(0, (p.likes || 0) - 1) : (p.likes || 0) + 1
        };
      }
      return p;
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);

    // Gửi thông báo khi người khác thả react (thích) bài viết
    if (!hasLiked && !isSamePerson(targetPost, actor)) {
      const target = buildRecipientTarget(targetPost);
      if (target) {
        addNotification({
          type: 'forum_react',
          title: `${actor.name || 'Một thành viên'} đã thích bài viết của bạn`,
          content: `"${makeSnippet(targetPost.title || targetPost.content)}"`,
          url: `/forum?postId=${postId}`,
          ...target,
          author: actor.name || 'Thành viên',
          isSystemAuto: true,
          dedupeKey: `react_post_${postId}_${userId}`,
          meta: { postId, actorId: userId }
        });
      }
    }
  }, [addNotification]);

  const toggleCommentLike = useCallback((postId, commentId, userOrId) => {
    const actor = typeof userOrId === 'object' && userOrId !== null
      ? userOrId
      : { id: userOrId, name: 'Một thành viên' };
    const userId = actor.id;
    if (!userId) return;

    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const targetPost = latestPosts.find(p => p.id === postId);
    const targetComment = targetPost?.comments?.find(c => c.id === commentId);
    if (!targetPost || !targetComment) return;

    const likedByList = Array.isArray(targetComment.likedBy) ? targetComment.likedBy : [];
    const hasLiked = likedByList.includes(userId);

    const nextPosts = latestPosts.map(p => {
      if (p.id !== postId) return p;
      return {
        ...p,
        comments: (p.comments || []).map(c => {
          if (c.id !== commentId) return c;
          const list = Array.isArray(c.likedBy) ? c.likedBy : [];
          return {
            ...c,
            likedBy: hasLiked ? list.filter(id => id !== userId) : [...list, userId],
            likes: hasLiked ? Math.max(0, (c.likes || 0) - 1) : (c.likes || 0) + 1
          };
        })
      };
    });
    saveToStorage(POSTS_KEY, nextPosts);
    setPosts(nextPosts);

    // Gửi thông báo khi người khác thả react (thích) bình luận
    if (!hasLiked && !isSamePerson(targetComment, actor)) {
      const target = buildRecipientTarget(targetComment);
      if (target) {
        addNotification({
          type: 'forum_react',
          title: `${actor.name || 'Một thành viên'} đã thích bình luận của bạn`,
          content: `"${makeSnippet(targetComment.content)}"`,
          url: `/forum?postId=${postId}`,
          ...target,
          author: actor.name || 'Thành viên',
          isSystemAuto: true,
          dedupeKey: `react_comment_${commentId}_${userId}`,
          meta: { postId, commentId, actorId: userId }
        });
      }
    }
  }, [addNotification]);

  const editPost = useCallback((postId, updatedData) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const latestPending = readFromStorage(PENDING_KEY, initialPending);
    const nextPosts = latestPosts.map(p => (p.id === postId ? { ...p, ...updatedData } : p));
    const nextPending = latestPending.map(p => (p.id === postId ? { ...p, ...updatedData } : p));
    saveToStorage(POSTS_KEY, nextPosts);
    saveToStorage(PENDING_KEY, nextPending);
    setPosts(nextPosts);
    setPendingPosts(nextPending);
  }, []);

  const deletePost = useCallback((postId) => {
    const latestPosts = readFromStorage(POSTS_KEY, initialPosts);
    const latestPending = readFromStorage(PENDING_KEY, initialPending);
    const latestReports = readFromStorage(REPORTS_KEY, []);
    const nextPosts = latestPosts.filter(p => p.id !== postId);
    const nextPending = latestPending.filter(p => p.id !== postId);
    const nextReports = latestReports.filter(r => !(r.targetId === postId && r.type === 'post'));
    saveToStorage(POSTS_KEY, nextPosts);
    saveToStorage(PENDING_KEY, nextPending);
    saveToStorage(REPORTS_KEY, nextReports);
    setPosts(nextPosts);
    setPendingPosts(nextPending);
    setReports(nextReports);
  }, []);

  const reportContent = useCallback((type, targetId, reason, author, contentSnippet) => {
    const latestReports = readFromStorage(REPORTS_KEY, []);
    const newReport = {
      id: Date.now(),
      type, // 'post' or 'comment'
      targetId,
      reason,
      reporter: author,
      contentSnippet,
      createdAt: Date.now()
    };
    const nextReports = [newReport, ...latestReports];
    saveToStorage(REPORTS_KEY, nextReports);
    setReports(nextReports);

    addNotification({
      type: 'forum_report',
      title: 'Báo cáo vi phạm mới trên diễn đàn',
      content: `${author} đã báo cáo ${type === 'post' ? 'bài viết' : 'bình luận'}: ${reason}`,
      url: '/staff/forum/reports',
      recipientRole: 'Staff',
      author,
      isSystemAuto: true,
      meta: { reportId: newReport.id }
    });
  }, [addNotification]);

  const resolveReport = useCallback((reportId) => {
    const latestReports = readFromStorage(REPORTS_KEY, []);
    const nextReports = latestReports.filter(r => r.id !== reportId);
    saveToStorage(REPORTS_KEY, nextReports);
    setReports(nextReports);
  }, []);

  return (
    <ForumContext.Provider value={{
      posts, pendingPosts, reports,
      addPendingPost, approvePost, rejectPost,
      addComment, deleteComment, toggleHideComment, toggleCommentVisibility: toggleHideComment, editComment,
      toggleLike, toggleCommentLike, editPost, deletePost,
      reportContent, resolveReport
    }}>
      {children}
    </ForumContext.Provider>
  );
};
