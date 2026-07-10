"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import TravelGlobe from "./TravelGlobe";

type Journey = {
  id: string;
  city: string;
  cityZh: string;
  country: string;
  date: string;
  days: string;
  visitDate?: string;
  endDate?: string;
  visitTime?: string;
  photo?: string;
  note: string;
  accent: string;
  latitude: number;
  longitude: number;
};

const STORAGE_KEY = "travel-globe-journeys-v1";
const accentChoices = ["#d95f46", "#d3a24a", "#5d8e86", "#b06a52", "#6a7892"];

const starterJourneys: Journey[] = [
  { id: "kyoto", city: "Kyoto", cityZh: "京都", country: "JAPAN", date: "2025.04.12 — 04.18", days: "7 DAYS", visitDate: "2025-04-12", endDate: "2025-04-18", note: "清晨的哲學之道還留著薄霧。沿著鴨川慢慢走，才發現旅行最珍貴的，是讓時間回到自己的速度。", accent: "#d95f46", latitude: 35.0116, longitude: 135.7681 },
  { id: "paris", city: "Paris", cityZh: "巴黎", country: "FRANCE", date: "2024.09.03 — 09.09", days: "7 DAYS", visitDate: "2024-09-03", endDate: "2024-09-09", note: "從左岸書店走到塞納河畔，把午後留給沒有目的的散步。城市的光，總在轉角比地圖早一步出現。", accent: "#d3a24a", latitude: 48.8566, longitude: 2.3522 },
  { id: "reykjavik", city: "Reykjavík", cityZh: "雷克雅維克", country: "ICELAND", date: "2024.02.18 — 02.24", days: "7 DAYS", visitDate: "2024-02-18", endDate: "2024-02-24", note: "黑沙灘、低垂的雲和一路向北的風。夜裡抬頭等極光，像是在世界邊緣收下一封綠色的信。", accent: "#5d8e86", latitude: 64.1466, longitude: -21.9426 },
  { id: "melbourne", city: "Melbourne", cityZh: "墨爾本", country: "AUSTRALIA", date: "2023.11.06 — 11.14", days: "9 DAYS", visitDate: "2023-11-06", endDate: "2023-11-14", note: "咖啡香藏在巷弄裡，電車沿著午後的光往前。城市的節奏不急，剛好適合把每一天細細收藏。", accent: "#b06a52", latitude: -37.8136, longitude: 144.9631 },
];

function dateLabel(from: string, to: string) {
  const format = (value: string) => value.replaceAll("-", ".");
  return to ? `${format(from)} — ${format(to)}` : format(from);
}

function dayLabel(from: string, to: string) {
  if (!from || !to) return "ONE DAY";
  const days = Math.max(1, Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000) + 1);
  return `${days} DAY${days === 1 ? "" : "S"}`;
}

async function compressPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("相片無法讀取"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("相片格式無法使用"));
      image.onload = () => {
        const scale = Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [journeys, setJourneys] = useState<Journey[]>(starterJourneys);
  const [activeId, setActiveId] = useState(starterJourneys[0].id);
  const [isReady, setIsReady] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formPhoto, setFormPhoto] = useState("");
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Journey[];
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((item) => item.id && Number.isFinite(item.latitude) && Number.isFinite(item.longitude))) {
          setJourneys(parsed);
          setActiveId(parsed[0]?.id ?? "");
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsReady(true);
  }, []);

  useEffect(() => {
    if (isReady) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(journeys));
  }, [journeys, isReady]);

  const active = Math.max(0, journeys.findIndex((journey) => journey.id === activeId));
  const trip = journeys[active];
  const editing = journeys.find((journey) => journey.id === editingId);
  const stats = useMemo(() => ({ cities: journeys.length, days: journeys.reduce((total, journey) => total + Number(journey.days.split(" ")[0] || 0), 0) }), [journeys]);

  function selectJourney(index: number) {
    setActiveId(journeys[index]?.id ?? "");
  }

  function openPlaceForm(journey?: Journey) {
    setEditingId(journey?.id ?? null);
    setFormPhoto(journey?.photo ?? "");
    setError("");
    setFormKey((value) => value + 1);
    setShowForm(true);
  }

  async function selectPhoto(file?: File) {
    if (!file) return;
    try {
      setFormPhoto(await compressPhoto(file));
      setError("");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "相片無法處理");
    }
  }

  function saveJourney(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const city = String(form.get("city") ?? "").trim();
    const country = String(form.get("country") ?? "").trim();
    const latitude = Number(form.get("latitude"));
    const longitude = Number(form.get("longitude"));
    const from = String(form.get("from") ?? "");
    const to = String(form.get("to") ?? "");
    const note = String(form.get("note") ?? "").trim();

    if (!city || !country || !from || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setError("請填寫城市、國家、日期與有效的經緯度。");
      return;
    }
    if (to && to < from) {
      setError("回程日期不能早於出發日期。");
      return;
    }

    const nextJourney: Journey = {
      id: editing?.id ?? crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      city,
      cityZh: String(form.get("cityZh") ?? "").trim() || city,
      country: country.toUpperCase(),
      date: dateLabel(from, to),
      days: dayLabel(from, to),
      visitDate: from,
      endDate: to,
      visitTime: String(form.get("time") ?? ""),
      note: note || "這一站的故事，等待你慢慢補上。",
      photo: formPhoto,
      accent: editing?.accent ?? accentChoices[journeys.length % accentChoices.length],
      latitude,
      longitude,
    };
    setJourneys((current) => editing ? current.map((journey) => journey.id === editing.id ? nextJourney : journey) : [nextJourney, ...current]);
    setActiveId(nextJourney.id);
    setError("");
    setShowForm(false);
    setEditingId(null);
  }

  function deleteJourney() {
    if (!trip) return;
    const remaining = journeys.filter((journey) => journey.id !== trip.id);
    setJourneys(remaining);
    setActiveId(remaining[0]?.id ?? "");
    setDeleteArmed(false);
  }

  return (
    <main>
      <nav className="nav" aria-label="主要導覽">
        <a className="brand" href="#top" aria-label="Travel Globe 首頁"><span className="brand-mark">TG</span><span><strong>TRAVEL GLOBE</strong><small>我的旅行地球儀</small></span></a>
        <div className="nav-links"><a href="#journeys">旅行足跡</a><a href="#about">關於這本地圖</a><button className="sound" aria-label="播放旅行環境音">♪</button></div>
      </nav>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">A PERSONAL ATLAS · 2023—2025</p>
          <h1>把走過的世界，<br /><em>收藏成一顆星球。</em></h1>
          <p className="intro">每一個座標，都留著一段故事。轉動地球儀，重返那些讓時間慢下來的地方。</p>
          <a className="primary-cta" href="#journeys">開始探索 <span>↘</span></a>
          <div className="stats" aria-label="旅行統計"><div><strong>{String(stats.cities).padStart(2, "0")}</strong><span>城市<br />CITIES</span></div><div><strong>{String(stats.days).padStart(2, "0")}</strong><span>天數<br />DAYS AWAY</span></div><div><strong>∞</strong><span>故事<br />STORIES</span></div></div>
        </div>
        <div className="globe-stage">
          <TravelGlobe places={journeys} active={active} onSelect={selectJourney} />
          <button className="add-place-fab" type="button" onClick={() => openPlaceForm()}>＋ 新增地點</button>
          <p className="globe-hint">DRAG TO ROTATE · 拖動地球 · 選擇座標</p>
        </div>
      </section>

      <section className="journeys" id="journeys">
        <div className="section-heading"><p className="eyebrow">SELECTED JOURNAL · 旅行手記</p><h2>最近停留的地方</h2></div>
        {trip ? (
          <article className="journal-card" style={{ "--trip-accent": trip.accent } as React.CSSProperties}>
            <div className="postcard-art" aria-hidden="true" style={trip.photo ? { backgroundImage: `linear-gradient(rgba(34,52,43,.13), rgba(34,52,43,.22)), url(${trip.photo})` } : undefined}><span className="sun" /><span className="mountain mountain-one" /><span className="mountain mountain-two" /><span className="postcard-label">AIR MAIL · {trip.country}</span></div>
            <div className="journal-copy">
              <div className="journal-meta"><span>{trip.country}</span><span>{trip.days}</span></div>
              <h3>{trip.city}<small>{trip.cityZh}</small></h3>
              <p className="trip-date">{trip.date}{trip.visitTime && <span> · {trip.visitTime}</span>}</p><p className="trip-note">{trip.note}</p>
              <div className="journal-actions"><button type="button" onClick={() => openPlaceForm()}>＋ 新增地點</button><button type="button" onClick={() => openPlaceForm(trip)}>編輯文字／相片</button>{deleteArmed ? <span className="delete-confirm"><span>刪除「{trip.cityZh}」？</span><button type="button" onClick={() => setDeleteArmed(false)}>取消</button><button className="delete-journey" type="button" onClick={deleteJourney}>確認刪除</button></span> : <button className="delete-journey" type="button" onClick={() => setDeleteArmed(true)}>刪除此地點</button>}</div>
              <div className="city-tabs" aria-label="選擇旅行城市">{journeys.map((item, index) => <button key={item.id} onClick={() => selectJourney(index)} className={index === active ? "active" : ""}>{String(index + 1).padStart(2, "0")} {item.cityZh}</button>)}</div>
            </div>
          </article>
        ) : (
          <div className="empty-journeys"><p className="eyebrow">THE MAP AWAITS</p><h3>從第一個座標開始。</h3><button type="button" onClick={() => openPlaceForm()}>＋ 新增第一個地點</button></div>
        )}
      </section>

      <footer id="about"><p>一張持續長大的私人世界地圖。</p><span>TRAVEL GLOBE © 2026</span></footer>

      {showForm && (
        <div className="place-modal" role="dialog" aria-modal="true" aria-labelledby="place-form-title">
          <form className="place-form" key={formKey} onSubmit={saveJourney}>
            <div className="form-heading"><div><p className="eyebrow">{editing ? "EDITED MEMORY" : "NEW COORDINATE"}</p><h2 id="place-form-title">{editing ? "補完這段旅程" : "收藏新的地方"}</h2></div><button type="button" className="close-form" onClick={() => setShowForm(false)} aria-label="關閉">×</button></div>
            <div className="field-grid"><label>城市名稱<input name="city" placeholder="例如：Lisbon" defaultValue={editing?.city} autoFocus required /></label><label>中文名稱（選填）<input name="cityZh" placeholder="例如：里斯本" defaultValue={editing?.cityZh} /></label></div>
            <label>國家／地區<input name="country" placeholder="例如：Portugal" defaultValue={editing?.country} required /></label>
            <div className="field-grid"><label>緯度<input name="latitude" type="number" step="any" min="-90" max="90" placeholder="38.7223" defaultValue={editing?.latitude} required /></label><label>經度<input name="longitude" type="number" step="any" min="-180" max="180" placeholder="-9.1393" defaultValue={editing?.longitude} required /></label></div>
            <div className="field-grid"><label>出發日期<input name="from" type="date" defaultValue={editing?.visitDate} required /></label><label>回程日期（選填）<input name="to" type="date" defaultValue={editing?.endDate} /></label></div>
            <label>時間（選填）<input name="time" type="time" defaultValue={editing?.visitTime} /></label>
            <label>旅行相片<input name="photo" type="file" accept="image/*" onChange={(event) => selectPhoto(event.currentTarget.files?.[0])} /></label>
            {formPhoto && <div className="photo-preview" style={{ backgroundImage: `url(${formPhoto})` }}><button type="button" onClick={() => setFormPhoto("")}>移除相片</button></div>}
            <label>這一站的小記<textarea name="note" rows={3} placeholder="留下一段讓你想回來的記憶……" defaultValue={editing?.note} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="save-place" type="submit">{editing ? "儲存這段旅程" : "收藏這個座標"} <span>↗</span></button>
            <p className="form-footnote">相片會先壓縮，並和旅程資料一同儲存在這台裝置的瀏覽器中。</p>
          </form>
        </div>
      )}
    </main>
  );
}
