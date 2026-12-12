'use client';

import { useState } from 'react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import Toast from '@/components/ui/Toast';

export default function FeedbackPage() {
  const [nickname, setNickname] = useState('');
  const [contact, setContact] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: nickname.trim(), contact: contact.trim(), content: content.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '提交失败');

      setMsg({ type: 'success', text: '感谢您的反馈！' });
      setNickname('');
      setContact('');
      setContent('');
    } catch (err) {
      setMsg({ type: 'error', text: err instanceof Error ? err.message : '提交失败，请稍后重试' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full p-4 md:p-6 min-h-full lg:h-full flex flex-col gap-5">
      <PageHeader title="意见箱" description="遇到了什么问题，或有什么探店时想用的功能？" />

      <div className="flex-1 flex items-start justify-center">
        <div className="w-full">
          <Card padding="lg" className="space-y-5">
            {msg && <Toast variant={msg.type === 'success' ? 'success' : 'error'}>{msg.text}</Toast>}

            <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
              <Input
                id="nickname"
                label="昵称（选填）" maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="您的称呼"
              />

              <Input
                id="contact"
                label="联系方式（选填）" maxLength={80}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="邮箱或其他联系方式"
              />

              <div className="sm:col-span-2"><Textarea
                id="content"
                label="意见内容 *"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="请写下您的建议或意见..."
                rows={6} maxLength={2000}
                required
              />

              <div className="text-muted text-right mt-1 text-xs">{content.length} / 2000</div>
              </div>
              <Button type="submit" className="sm:col-span-2" disabled={submitting || !content.trim()}>
                {submitting ? '提交中...' : '提交反馈'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
