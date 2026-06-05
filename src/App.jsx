import { useEffect, useMemo, useState } from 'react';
import { addMessage, clearLocalMessages, getMessages, storageMode } from './lib/messages';

const moodOptions = [
  { value: 'curious', label: '好奇' },
  { value: 'warm', label: '温暖' },
  { value: 'stuck', label: '卡住' },
  { value: 'bright', label: '开心' },
];

const moodLabels = moodOptions.reduce((labels, mood) => {
  labels[mood.value] = mood.label;
  return labels;
}, {});

const seedMessages = [
  {
    id: 'seed-1',
    name: 'Molly',
    mood: 'curious',
    content: '今天想把一个小想法真的放到网上，让朋友可以参与进来。',
    created_at: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
  },
  {
    id: 'seed-2',
    name: '匿名朋友',
    mood: 'warm',
    content: '这个留言箱很适合用来练完整工作流：提交、保存、展示、部署。',
    created_at: new Date(Date.now() - 1000 * 60 * 16).toISOString(),
  },
];

function formatTime(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function App() {
  const [messages, setMessages] = useState(seedMessages);
  const [form, setForm] = useState({
    name: '',
    content: '',
    mood: 'curious',
    anonymous: true,
  });
  const [status, setStatus] = useState('idle');
  const [activeMood, setActiveMood] = useState('all');
  const [error, setError] = useState('');

  const filteredMessages = useMemo(() => {
    if (activeMood === 'all') {
      return messages;
    }

    return messages.filter((message) => message.mood === activeMood);
  }, [activeMood, messages]);

  const canSubmit = form.content.trim().length >= 2 && status !== 'saving';

  useEffect(() => {
    let ignore = false;

    async function loadMessages() {
      setStatus('loading');
      setError('');

      try {
        const savedMessages = await getMessages();
        if (!ignore && savedMessages.length > 0) {
          setMessages(savedMessages);
        }
      } catch (nextError) {
        if (!ignore) {
          setError('读取云端数据失败，当前显示本地示例数据。');
          console.error(nextError);
        }
      } finally {
        if (!ignore) {
          setStatus('idle');
        }
      }
    }

    loadMessages();

    return () => {
      ignore = true;
    };
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetLocalDemo = () => {
    clearLocalMessages();
    setMessages(seedMessages);
    setActiveMood('all');
    setStatus('idle');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    const payload = {
      name: form.anonymous ? '匿名朋友' : form.name.trim() || '未署名',
      mood: form.mood,
      content: form.content.trim(),
    };

    setStatus('saving');
    setError('');

    try {
      const savedMessage = await addMessage(payload);
      setMessages((current) => [savedMessage, ...current]);
      setForm((current) => ({ ...current, name: '', content: '' }));
      setStatus('saved');
      window.setTimeout(() => setStatus('idle'), 1800);
    } catch (nextError) {
      setError('保存失败了，先检查网络或 Supabase 配置。');
      setStatus('idle');
      console.error(nextError);
    }
  };

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <nav className="topbar" aria-label="项目导航">
          <span className="brand-mark">M</span>
          <span className="brand-name">Moodbox</span>
          <span className="storage-pill">{storageMode === 'supabase' ? 'Supabase 云端' : '本地存储'}</span>
          {storageMode === 'local' && (
            <button className="reset-button" type="button" onClick={resetLocalDemo}>
              重置本地
            </button>
          )}
        </nav>

        <div className="hero-grid">
          <div className="intro-copy">
            <p className="eyebrow">一天完成的小项目</p>
            <h1>一个可以分享给朋友的匿名留言箱。</h1>
            <p className="lede">
              填一句话，选一个心情，它会保存下来并显示在公共墙上。适合跑通 GitHub、部署、数据存储和基础交互。
            </p>
          </div>

          <form className="message-form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="name">
              昵称
            </label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="可留空"
              disabled={form.anonymous}
            />

            <div className="switch-row">
              <span>匿名发布</span>
              <button
                className={`switch ${form.anonymous ? 'on' : ''}`}
                type="button"
                aria-pressed={form.anonymous}
                onClick={() => updateField('anonymous', !form.anonymous)}
              >
                <span />
              </button>
            </div>

            <label className="field-label" htmlFor="content">
              留言
            </label>
            <textarea
              id="content"
              value={form.content}
              onChange={(event) => updateField('content', event.target.value)}
              placeholder="今天想留下些什么？"
              maxLength={180}
            />

            <div className="mood-row" aria-label="选择心情">
              {moodOptions.map((mood) => (
                <button
                  key={mood.value}
                  className={`mood-button ${form.mood === mood.value ? 'active' : ''}`}
                  type="button"
                  onClick={() => updateField('mood', mood.value)}
                >
                  {mood.label}
                </button>
              ))}
            </div>

            <button className="submit-button" type="submit" disabled={!canSubmit}>
              {status === 'saving' ? '保存中' : '发布留言'}
            </button>

            {status === 'saved' && <p className="form-note success">已保存，公共墙更新了。</p>}
            {error && <p className="form-note error">{error}</p>}
          </form>
        </div>
      </section>

      <section className="wall-section" aria-labelledby="wall-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Public Wall</p>
            <h2 id="wall-title">留言墙</h2>
          </div>
          <span className="count-label">{filteredMessages.length} 条</span>
        </div>

        <div className="filter-row" aria-label="筛选留言">
          <button className={activeMood === 'all' ? 'active' : ''} type="button" onClick={() => setActiveMood('all')}>
            全部
          </button>
          {moodOptions.map((mood) => (
            <button
              key={mood.value}
              className={activeMood === mood.value ? 'active' : ''}
              type="button"
              onClick={() => setActiveMood(mood.value)}
            >
              {mood.label}
            </button>
          ))}
        </div>

        <div className="message-grid">
          {filteredMessages.map((message) => (
            <article className="message-card" key={message.id}>
              <div className="card-topline">
                <strong>{message.name}</strong>
                <span>{formatTime(message.created_at)}</span>
              </div>
              <p>{message.content}</p>
              <span className={`tag tag-${message.mood}`}>{moodLabels[message.mood] ?? '留言'}</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default App;
