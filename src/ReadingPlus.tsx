import { useEffect, useRef, useState } from "react";
import books from "./data/published.json";
import songs from "./data/songs.json";
import { rhymes } from "./data/tools.json";
import { Chips, toggle } from "./common";
import { useExtra } from "./utils";
export function Published({ q }) {
  const [tab, set] = useState("全部");
  return (
    <>
      <Chips
        list={["全部", ...new Set(books.map((b) => b.category))]}
        value={tab}
        set={set}
      />
      {books
        .filter(
          (b) =>
            (tab === "全部" || b.category === tab) &&
            JSON.stringify(b).includes(q),
        )
        .map((b) => (
          <article key={b.isbn}>
            <h3>{b.name}</h3>
            <small>
              {b.author} · {b.publisher} · ISBN {b.isbn}
            </small>
            <p>{b.category} · 建议共读 24–36 个月</p>
            <b>{b.goal}</b>
            <p>{b.guide}</p>
            <small>仅列书目及原创导读。图文版权归原权利人。 </small>
            <a href={b.url} target="_blank" rel="noreferrer">
              出版社书目
            </a>
          </article>
        ))}
    </>
  );
}
export function Rhymes() {
  return (
    <div className="two">
      {rhymes.map((r, i) => {
        const [title, words, guide] = r.split("|");
        return (
          <article key={title}>
            <small>{i < 2 ? "手指谣" : "节奏模仿"} · 原创</small>
            <h3>{title}</h3>
            <p>{words}</p>
            <b>{guide}</b>
          </article>
        );
      })}
    </div>
  );
}
export function Voices() {
  const app = useExtra(),
    latest = useRef(app);
  latest.current = app;
  const { x, patch, notice } = app,
    [id, set] = useState("s0"),
    [running, record] = useState(false),
    rec = useRef<MediaRecorder | null>(null);
  const song = songs.find((a) => a.id === id)!;
  useEffect(
    () => () => {
      if (rec.current) {
        rec.current.onstop = null;
        rec.current.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  async function add(file: Blob) {
    if (
      !file.type.startsWith("audio/") ||
      file.size > 10 * 1024 * 1024 ||
      !file.size
    )
      return notice("仅支持 10 MB 内的有效音频");
    const reader = new FileReader();
    reader.onerror = () => notice("音频读取失败");
    reader.onload = async () => {
      const data = String(reader.result),
        audio = new Audio(data);
      audio.onerror = () => notice("当前设备无法解码此音频");
      audio.onloadedmetadata = async () => {
        if (
          await latest.current.patch({
            voices: { ...latest.current.x.voices, [id]: data },
          })
        )
          notice("已保存真人录音");
      };
    };
    reader.readAsDataURL(file);
  }
  async function start() {
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream),
        parts: Blob[] = [];
      rec.current = recorder;
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        record(false);
        add(new Blob(parts, { type: recorder.mimeType.split(";")[0] }));
      };
      recorder.start();
      record(true);
      setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 60000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      notice("无法录音，请检查麦克风权限或导入音频");
    }
  }
  return (
    <>
      <article>
        <small>真人普通话 · 唐诗</small>
        <h3>黄鹤楼送孟浩然之广陵</h3>
        <p>李白 · 听到“帆”时用手掌当小船，沿着想象中的江水慢慢远去。</p>
        <audio
          controls
          preload="none"
          src="./poem.mp3"
          onError={() => notice("朗读音频加载失败")}
        />
        <small>
          朗读 Betty ·{" "}
          <a
            href="https://commons.wikimedia.org/wiki/File%3AZh-%E9%BB%84%E9%B9%A4%E6%A5%BC%E9%80%81%E5%AD%9F%E6%B5%A9%E7%84%B6%E4%B9%8B%E5%B9%BF%E9%99%B5%28%E6%9D%8E%E7%99%BD%29.ogg"
            target="_blank"
            rel="noreferrer"
          >
            Wikimedia Commons 原录音
          </a>{" "}
          · 仅由 OGG 转码 MP3，按{" "}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>{" "}
          分发。
        </small>
      </article>
      <article>
        <h3>家长普通话朗读</h3>
        <small>
          请只录制成人本人有权使用的内容。限时 60
          秒，离开本页会丢弃未保存的录音。仅存本机，包含在备份内。
        </small>
        <label>
          选择念唱词
          <select
            disabled={running}
            value={id}
            onChange={(e) => set(e.target.value)}
          >
            {songs.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {x.voices[a.id] ? " · 已录" : ""}
              </option>
            ))}
          </select>
        </label>
        <p>{song.words}</p>
        <button
          className="primary"
          onClick={() => (running ? rec.current?.stop() : start())}
        >
          {running ? "停止并保存" : "开始真人录音"}
        </button>
        <label>
          导入或替换朗读
          <input
            disabled={running}
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) add(file);
            }}
          />
        </label>
        {x.voices[id] && (
          <>
            <audio controls preload="none" src={x.voices[id]} />
            <button
              onClick={() => {
                if (confirm("移除这段录音？")) {
                  const voices = { ...x.voices };
                  delete voices[id];
                  patch({ voices });
                }
              }}
            >
              删除录音
            </button>
          </>
        )}
      </article>
    </>
  );
}
export function QueueButton({ id }) {
  const { x, patch } = useExtra();
  return (
    <button onClick={() => patch({ playlist: toggle(x.playlist, id) })}>
      {x.playlist.includes(id) ? "移出列表" : "加入列表"}
    </button>
  );
}
export function Queue() {
  const { x, patch, notice } = useExtra(),
    [pos, set] = useState(0),
    player = useRef<HTMLAudioElement>(null);
  const index = Math.min(pos, x.playlist.length - 1),
    id = x.playlist[index],
    a = songs.find((t) => t.id === id);
  if (!a) return <p>在儿歌页点「加入列表」后即可连续播放。</p>;
  return (
    <article>
      <b>
        {index + 1} / {x.playlist.length} · {a.name}
      </b>
      <audio
        controls
        ref={player}
        preload="metadata"
        src={x.voices[id] || a.audio}
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = x.progress[id] || 0;
        }}
        onPause={(e) => {
          const el = e.currentTarget;
          if (!el.ended && el.currentTime)
            patch({ progress: { ...x.progress, [id]: el.currentTime } });
        }}
        onEnded={() => {
          patch({ progress: { ...x.progress, [id]: 0 } });
          if (index + 1 < x.playlist.length) {
            set(index + 1);
            requestAnimationFrame(() =>
              player.current?.play().catch(() => notice("请点击播放继续")),
            );
          }
        }}
      />
      <small>暂停保存位置 · 有家长录音时优先播放录音</small>
      {x.playlist.map((k, i) => (
        <div className="between paper" key={k}>
          <button onClick={() => set(i)}>
            {songs.find((t) => t.id === k)?.name}
          </button>
          <QueueButton id={k} />
        </div>
      ))}
    </article>
  );
}
