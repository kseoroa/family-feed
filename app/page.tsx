'use client';

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Heart, MessageCircle, PlusCircle, LogOut } from "lucide-react";

// 가족 데이터 및 암호 매핑 시스템
const familyMembers = [
  { name: "공주", role: "엄마", bio: "체력 왕 🏔️", color: "bg-pink-100", code: "1" },
  { name: "문어", role: "아빠", bio: "밭일하기 🎃", color: "bg-blue-100", code: "2" },
  { name: "꼬질이", role: "첫째", bio: "눕기가 제일 좋아 🛌", color: "bg-purple-100", code: "3" },
  { name: "경토리", role: "막내", bio: "가족 웹사이트 제작 중ㅋㅋ 💻", color: "bg-green-100", code: "4" },
];

interface Comment {
  id: number;
  post_id: number;
  author: string;
  content: string;
}

interface Post {
  id: number;
  author: string;
  content: string;
  created_at: string;
  likes: { id: number; author: string }[];
  comments: Comment[];
}

export default function Home() {
  // 🔑 로그인 관련 상태 관리
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [inputCode, setInputCode] = useState("");
  const [loginError, setLoginError] = useState(false);

  // 피드 및 인풋 상태 관리
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [commentInputs, setCommentInputs] = useState<{ [key: number]: string }>({});

  // 🔄 Supabase 데이터 로드
  const fetchPosts = async () => {
    const { data, error } = await supabase
        .from('posts')
        .select(`*, likes (*), comments (*)`)
        .order('created_at', { ascending: false });

    if (error) console.error("데이터 로딩 실패:", error);
    else if (data) setPosts(data as Post[]);
  };

  // ⚡ 실시간 이벤트 구독 (새로고침 없이 갱신)
  useEffect(() => {
    fetchPosts();

    // 로컬 스토리지에 기존 로그인 정보가 있다면 불러오기 (가족들 매번 로그인 안 해도 되게 보완)
    const savedUser = localStorage.getItem("family_current_user");
    if (savedUser) setCurrentUser(savedUser);

    const channel = supabase
        .channel('schema-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public' }, () => { fetchPosts(); })
        .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // 🚪 로그인 처리 함수
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // 입력한 암호 코드가 일치하는 가족 구성원 찾기
    const member = familyMembers.find(m => m.code === inputCode.trim());

    if (member) {
      setCurrentUser(member.name);
      localStorage.setItem("family_current_user", member.name); // 세션 기억
      setLoginError(false);
      setInputCode("");
    } else {
      setLoginError(true);
    }
  };

  // 🏃 로그아웃 처리 함수
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("family_current_user");
  };

  // 🗣️ 새 글 등록 (Insert)
  const handleCreatePost = async () => {
    if (!newPostContent.trim() || !currentUser) return;

    const { error } = await supabase
        .from('posts')
        .insert([{ author: currentUser, content: newPostContent }]);

    if (error) console.error(error);
    setNewPostContent("");
    setIsDialogOpen(false);
  };

  // 💬 댓글 등록 (Insert)
  const handleCreateComment = async (postId: number) => {
    const commentText = commentInputs[postId];
    if (!commentText || !commentText.trim() || !currentUser) return;

    const { error } = await supabase
        .from('comments')
        .insert([{ post_id: postId, author: currentUser, content: commentText }]);

    if (error) console.error(error);
    setCommentInputs({ ...commentInputs, [postId]: "" });
  };

  // ❤️ 좋아요 토글 (Insert / Delete)
  const handleToggleLike = async (post: Post) => {
    if (!currentUser) return;
    const myLike = post.likes?.find(like => like.author === currentUser);

    if (myLike) {
      await supabase.from('likes').delete().eq('id', myLike.id);
    } else {
      await supabase.from('likes').insert([{ post_id: post.id, author: currentUser }]);
    }
  };

  // -------------------------------------------------------------
  // 🔒 1. 로그인 안 되어 있을 때 보여주는 대문 화면
  // -------------------------------------------------------------
  if (!currentUser) {
    return (
        <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
          <Card className="w-full max-w-sm p-6 shadow-xl rounded-2xl bg-white border-none">
            <div className="text-center mb-6">
              <span className="text-4xl">🔑</span>
              <h1 className="text-2xl font-bold text-slate-800 mt-2">란득이네 아지트</h1>
              <p className="text-xs text-slate-400 mt-1">가족 암호를 입력해 주세요 (엄마1, 아빠2, 경연3, 경서4) </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-3">
              <Input
                  type="password"
                  pattern="[0-9]*" // 모바일에서 숫자 패드 바로 뜨게 배려
                  inputMode="numeric"
                  placeholder="암호 번호 입력..."
                  className="text-center text-lg h-12 focus-visible:ring-slate-400"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  autoFocus
              />
              {loginError && (
                  <p className="text-center text-xs text-red-500 font-medium">❌ 올바른 암호가 아닙니다!</p>
              )}
              <Button type="submit" className="h-12 text-base font-semibold">입장하기</Button>
            </form>
          </Card>
        </main>
    );
  }

  // -------------------------------------------------------------
  // 🏠 2. 로그인 성공 시 보여주는 진짜 메인 화면
  // -------------------------------------------------------------
  return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center p-4">
        <div className="w-full max-w-md bg-white min-h-screen shadow-md rounded-xl p-4 flex flex-col gap-6">

          {/* 헤더 영역 */}
          <header className="border-b pb-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800">🏠 우리집 아지트</h1>
              <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full font-medium text-slate-600">
              {currentUser} 접속 중
            </span>
            </div>

            <div className="flex items-center gap-1">
              {/* 새 글 쓰기 버튼 */}
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <PlusCircle className="w-6 h-6 text-slate-600" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>새로운 소식 전하기 📢</DialogTitle>
                  </DialogHeader>
                  <div className="flex flex-col gap-4 py-4">
                  <textarea
                      className="w-full min-h-[100px] p-2 border rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-slate-400"
                      placeholder={`${currentUser}(으)로 글을 작성합니다. 오늘 어떤 일이 있었나요?`}
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                  />
                    <Button onClick={handleCreatePost} className="w-full">올리기</Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* 로그아웃 버튼 */}
              <Button onClick={handleLogout} variant="ghost" size="icon" title="다른 가족으로 로그인">
                <LogOut className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </Button>
            </div>
          </header>

          {/* 1. 가족 소개 섹션 */}
          <section>
            <h2 className="text-sm font-semibold text-slate-500 mb-3">가족 프로필</h2>
            <div className="grid grid-cols-2 gap-3">
              {familyMembers.map((member) => (
                  <Card key={member.name} className={`${member.color} border-none shadow-sm ${currentUser === member.name ? "ring-2 ring-slate-400 ring-offset-2" : ""}`}>
                    <CardHeader className="p-3 pb-1">
                      <CardTitle className="text-base flex items-center justify-between">
                        <span>{member.name}</span>
                        <span className="text-xs text-slate-500 font-normal">{member.role}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                      <p className="text-xs text-slate-600 break-keep">{member.bio}</p>
                    </CardContent>
                  </Card>
              ))}
            </div>
          </section>

          <hr />

          {/* 2. 피드 타임라인 섹션 */}
          <section className="flex flex-col gap-4 flex-1">
            <h2 className="text-sm font-semibold text-slate-500">최근 소식</h2>

            {posts.map((post) => {
              const isLikedByMe = post.likes?.some(like => like.author === currentUser);

              return (
                  <Card key={post.id} className="overflow-hidden">
                    <CardHeader className="p-3 pb-2 flex flex-row items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-sm">
                        {post.author[0]}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{post.author}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 flex flex-col gap-3">
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">{post.content}</p>

                      {/* 좋아요 / 댓글 아이콘 버튼 */}
                      <div className="flex items-center gap-4 text-slate-600 border-t border-b py-2">
                        <button
                            onClick={() => handleToggleLike(post)}
                            className={`flex items-center gap-1 text-xs transition ${isLikedByMe ? "text-red-500 font-semibold" : "hover:text-red-500"}`}
                        >
                          <Heart className={`w-4 h-4 ${isLikedByMe ? "fill-current" : ""}`} /> {post.likes?.length || 0}
                        </button>
                        <div className="flex items-center gap-1 text-xs">
                          <MessageCircle className="w-4 h-4" /> {post.comments?.length || 0}
                        </div>
                      </div>

                      {/* 댓글 목록 */}
                      {post.comments && post.comments.length > 0 && (
                          <div className="bg-slate-50 p-2 rounded text-xs flex flex-col gap-1">
                            {post.comments.map((comment) => (
                                <p key={comment.id}>
                                  <span className="font-semibold mr-1">{comment.author}:</span>
                                  <span className="text-slate-700">{comment.content}</span>
                                </p>
                            ))}
                          </div>
                      )}

                      {/* 댓글 입력창 */}
                      <div className="flex gap-2 items-center mt-1">
                        <Input
                            className="h-8 text-xs focus-visible:ring-slate-400"
                            placeholder={`${currentUser}(으)로 댓글 달기...`}
                            value={commentInputs[post.id] || ""}
                            onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCreateComment(post.id);
                            }}
                        />
                        <Button onClick={() => handleCreateComment(post.id)} size="sm" className="h-8 text-xs px-3">
                          게시
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
              );
            })}
          </section>
        </div>
      </main>
  );
}