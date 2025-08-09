import React, { useEffect, useMemo, useState } from "react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// 🔧 小工具
const uid = () => Math.random().toString(36).slice(2, 10);
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const load = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k) || ""); } catch { return d; }
};

// 🧱 單一課程卡片
function CourseCard({ course, onEdit, onDelete, dragging }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: course.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className={`group rounded-2xl p-3 bg-neutral-800/80 border border-neutral-700 shadow-sm hover:shadow-md select-none ${isDragging || dragging ? "opacity-70" : ""}`}>
      <div className="flex justify-between items-center gap-2">
        <div className="font-semibold text-neutral-50 truncate">{course.name}</div>
        <span className="text-sm px-2 py-0.5 rounded-full bg-neutral-700 text-neutral-200">{course.credits} 學分</span>
      </div>
      {course.note && <div className="text-xs text-neutral-400 mt-1 line-clamp-2">{course.note}</div>}
      <div className="opacity-0 group-hover:opacity-100 transition mt-2 flex gap-2">
        <button onClick={() => onEdit(course)} className="text-xs px-2 py-1 rounded-lg bg-neutral-700 hover:bg-neutral-600">編輯</button>
        <button onClick={() => onDelete(course)} className="text-xs px-2 py-1 rounded-lg bg-rose-700 hover:bg-rose-600">刪除</button>
      </div>
    </div>
  );
}

// 📦 欄位（學期）外框
function Column({ id, title, items, children, onAddQuick }) {
  const total = items.reduce((s, c) => s + Number(c.credits || 0), 0);
  return (
    <div className="flex flex-col bg-neutral-900/60 border border-neutral-700 rounded-2xl min-w-[280px] w-[320px] max-w-[360px]">
      <div className="px-4 py-3 flex items-center justify-between border-b border-neutral-700">
        <div>
          <div className="text-neutral-50 font-bold">{title}</div>
          <div className="text-xs text-neutral-400">本學期共 {total} 學分</div>
        </div>
        {onAddQuick && (
          <button onClick={onAddQuick} className="text-xs px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500">+ 新增</button>
        )}
      </div>
      <div className="p-3 space-y-3 overflow-y-auto max-h-[60vh] min-h-[120px]">
        {children}
        {items.length === 0 && (
          <div className="text-sm text-neutral-500 border border-dashed border-neutral-700 rounded-xl p-4 text-center">
            拖放課程到這裡
          </div>
        )}
      </div>
    </div>
  );
}

// ➕ 新增/編輯課程表單（簡易彈窗）
function CourseModal({ open, initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || "");
  const [credits, setCredits] = useState(initial?.credits || 0);
  const [note, setNote] = useState(initial?.note || "");

  useEffect(() => {
    if (open) {
      setName(initial?.name || "");
      setCredits(initial?.credits || 0);
      setNote(initial?.note || "");
    }
  }, [open, initial]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-neutral-900 border border-neutral-700 p-4">
        <div className="text-lg font-bold text-neutral-50 mb-2">{initial ? "編輯課程" : "新增課程"}</div>
        <div className="space-y-3">
          <label className="block text-sm">課程名稱
            <input value={name} onChange={(e)=>setName(e.target.value)} className="mt-1 w-full rounded-lg bg-neutral-800 border border-neutral-700 px-3 py-2" placeholder="例如：資料結構" />
          </label>
          <label className="block text-sm">學分數
            <input type="number" value={credits} onChange={(e)=>setCredits(Number(e.target.value))} className="mt-1 w-full rounded-lg bg-neutral-800 border border-neutral-700 px-3 py-2" />
          </label>
          <label className="block text-sm">備註（選填）
            <textarea value={note} onChange={(e)=>setNote(e.target.value)} className="mt-1 w-full rounded-lg bg-neutral-800 border border-neutral-700 px-3 py-2" placeholder="必選/選修、通識領域、限制學期…" />
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-3 py-2 rounded-lg bg-neutral-700 hover:bg-neutral-600">取消</button>
          <button onClick={()=> onSave({ ...(initial||{}), name, credits: Number(credits)||0, note })} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500">儲存</button>
        </div>
      </div>
    </div>
  );
}

// 🧮 簡易提示條
function Banner({ message, tone = "info", onClose }) {
  const toneMap = {
    info: "bg-blue-900/40 border-blue-700 text-blue-100",
    warn: "bg-amber-900/40 border-amber-700 text-amber-100",
    danger: "bg-rose-900/40 border-rose-700 text-rose-100",
    ok: "bg-emerald-900/40 border-emerald-700 text-emerald-100",
  };
  return (
    <div className={`rounded-xl border px-3 py-2 text-sm ${toneMap[tone]} flex items-center justify-between`}> 
      <span>{message}</span>
      <button onClick={onClose} className="text-xs underline/50 underline-offset-4">關閉</button>
    </div>
  );
}

// 🧭 主元件
export default function CoursePlanner() {
  const defaultSemesters = [
    { id: "backlog", title: "待選清單" },
    { id: "j3f", title: "大三上" },
    { id: "j3s", title: "大三下" },
    { id: "j4f", title: "大四上" },
    { id: "j4s", title: "大四下" },
    { id: "j5f", title: "大五上" },
    { id: "j5s", title: "大五下" },
    { id: "j6f", title: "大六上" },
    { id: "j6s", title: "大六下" },
  ];

  const [semesters] = useState(() => load("cp.semesters", defaultSemesters) || defaultSemesters);
  const [columns, setColumns] = useState(() => load("cp.columns", {
    backlog: [
      { id: uid(), name: "資料結構", credits: 3 },
      { id: uid(), name: "演算法", credits: 3 },
      { id: uid(), name: "機率統計", credits: 3 },
    ],
    j3f: [], j3s: [], j4f: [], j4s: [], j5f: [], j5s: [], j6f: [], j6s: [],
  }));
  const [targetCredits, setTargetCredits] = useState(() => load("cp.target", 128));
  const [perSemLimit, setPerSemLimit] = useState(() => load("cp.perlimit", 24));
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [banner, setBanner] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const allCourses = useMemo(() => Object.values(columns).flat(), [columns]);

  const assignedCredits = useMemo(() => {
    const ids = new Set(columns.backlog.map(c => c.id));
    return allCourses.filter(c => !ids.has(c.id)).reduce((s,c)=> s + Number(c.credits||0), 0);
  }, [allCourses, columns.backlog]);

  const remaining = Math.max(0, Number(targetCredits||0) - assignedCredits);

  useEffect(() => { save("cp.columns", columns); }, [columns]);
  useEffect(() => { save("cp.target", targetCredits); }, [targetCredits]);
  useEffect(() => { save("cp.perlimit", perSemLimit); }, [perSemLimit]);
  useEffect(() => { save("cp.semesters", semesters); }, [semesters]);

  function addCourseQuick() {
    setEditing({ id: uid(), name: "", credits: 1, note: "" });
    setModalOpen(true);
  }

  function handleSave(course) {
    setModalOpen(false);
    if (!course.name) return;
    // 若是編輯既有課程
    const existsId = allCourses.some(c => c.id === course.id);
    if (existsId) {
      const updated = Object.fromEntries(Object.entries(columns).map(([colId, list]) => [
        colId,
        list.map(c => c.id === course.id ? { ...c, ...course } : c)
      ]));
      setColumns(updated);
    } else {
      setColumns(prev => ({ ...prev, backlog: [{ ...course }, ...prev.backlog] }));
    }
  }

  function handleDelete(course) {
    const updated = Object.fromEntries(Object.entries(columns).map(([colId, list]) => [
      colId, list.filter(c => c.id !== course.id)
    ]));
    setColumns(updated);
  }

  function findContainer(id) {
    if (columns[id]) return id; // 欄位本身
    return Object.keys(columns).find(colId => columns[colId].some(c => c.id === id));
  }

  function onDragStart(e) { setActiveId(e.active.id); }

  function onDragOver(e) {
    const { active, over } = e;
    if (!over) return;
    const activeContainer = findContainer(active.id);
    const overContainer = findContainer(over.id);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setColumns(prev => {
      const activeItems = prev[activeContainer];
      const overItems = prev[overContainer];
      const activeIndex = activeItems.findIndex(i => i.id === active.id);
      const overIndex = overItems.findIndex(i => i.id === over.id);
      const item = activeItems[activeIndex];

      const newActive = [...activeItems];
      newActive.splice(activeIndex, 1);
      const newOver = [...overItems];
      newOver.splice(overIndex >= 0 ? overIndex : overItems.length, 0, item);

      return { ...prev, [activeContainer]: newActive, [overContainer]: newOver };
    });
  }

  function onDragEnd(e) {
    const { active, over } = e;
    if (!over) { setActiveId(null); return; }

    const activeContainer = findContainer(active.id);
    const overContainer = findContainer(over.id);

    if (!activeContainer || !overContainer) { setActiveId(null); return; }

    if (activeContainer === overContainer) {
      // 同欄位內排序
      const col = columns[activeContainer];
      const oldIndex = col.findIndex(i => i.id === active.id);
      const newIndex = col.findIndex(i => i.id === over.id);
      const newCol = arrayMove(col, oldIndex, newIndex);
      setColumns(prev => ({ ...prev, [activeContainer]: newCol }));
    }

    setActiveId(null);

    // 拖放完成後進行提醒
    const overLimitCols = Object.entries(columns).filter(([id, list]) => id !== 'backlog' && list.reduce((s,c)=>s+Number(c.credits||0), 0) > perSemLimit);
    if (remaining > 0) {
      setBanner({ tone: "warn", message: `提醒：尚有 ${remaining} 學分未規劃到學期。` });
    } else if (remaining === 0) {
      setBanner({ tone: "ok", message: "恭喜！已達成目標總學分。記得檢查必修/選修門檻。" });
    }
    if (overLimitCols.length > 0) {
      setBanner({ tone: "danger", message: `注意：${overLimitCols.map(([_,l],i)=>`第${i+1}欄`).join('、')} 超過單學期上限 ${perSemLimit} 學分。` });
    }
  }

  const activeCourse = activeId ? allCourses.find(c => c.id === activeId) : null;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur border-b border-neutral-800 bg-neutral-950/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-black tracking-tight">選課規劃試算（大三～大六）</div>
            <span className="text-sm text-neutral-400">拖放安排、即時計算學分</span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm flex items-center gap-2">畢業門檻
              <input type="number" value={targetCredits}
                onChange={(e)=> setTargetCredits(Number(e.target.value)||0)}
                className="w-24 rounded-lg bg-neutral-800 border border-neutral-700 px-2 py-1" />
              <span className="text-xs text-neutral-400">學分</span>
            </label>
            <label className="text-sm flex items-center gap-2">單學期上限
              <input type="number" value={perSemLimit}
                onChange={(e)=> setPerSemLimit(Number(e.target.value)||0)}
                className="w-20 rounded-lg bg-neutral-800 border border-neutral-700 px-2 py-1" />
              <span className="text-xs text-neutral-400">學分</span>
            </label>
            <button onClick={()=>{ setEditing({ id: uid(), name: "", credits: 1, note: "" }); setModalOpen(true); }}
              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500">+ 新增課程</button>
          </div>
        </div>
      </header>

      {/* Summary Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-neutral-800 p-4 bg-neutral-900/50">
          <div className="text-sm text-neutral-400">已規劃學分（不含待選）</div>
          <div className="text-2xl font-bold">{assignedCredits}</div>
        </div>
        <div className="rounded-2xl border border-neutral-800 p-4 bg-neutral-900/50">
          <div className="text-sm text-neutral-400">尚需學分</div>
          <div className={`text-2xl font-bold ${remaining>0?"text-amber-300":"text-emerald-300"}`}>{remaining}</div>
        </div>
        <div className="rounded-2xl border border-neutral-800 p-4 bg-neutral-900/50">
          <div className="text-sm text-neutral-400">待選清單課程數</div>
          <div className="text-2xl font-bold">{columns.backlog.length}</div>
        </div>
        {banner && (
          <div className="md:col-span-3"><Banner {...banner} onClose={()=>setBanner(null)} /></div>
        )}
      </div>

      {/* Board */}
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd}>
        <div className="max-w-[1600px] mx-auto px-4 pb-8 overflow-x-auto">
          <div className="flex gap-4 min-w-max">
            {semesters.map(({ id, title }) => (
              <SortableContext key={id} items={columns[id].map(c=>c.id)} strategy={verticalListSortingStrategy}>
                <Column id={id} title={title} items={columns[id]} onAddQuick={id==='backlog'?addCourseQuick:undefined}>
                  {columns[id].map(course => (
                    <CourseCard key={course.id} course={course} onEdit={(c)=>{ setEditing(c); setModalOpen(true); }} onDelete={handleDelete} dragging={activeId===course.id} />
                  ))}
                </Column>
              </SortableContext>
            ))}
          </div>
        </div>
        <DragOverlay>
          {activeCourse ? (
            <div className="rounded-2xl p-3 bg-neutral-800 border border-neutral-700 w-[300px] shadow-xl">
              <div className="flex justify-between items-center">
                <div className="font-semibold">{activeCourse.name}</div>
                <span className="text-sm px-2 py-0.5 rounded-full bg-neutral-700">{activeCourse.credits} 學分</span>
              </div>
              {activeCourse.note && <div className="text-xs text-neutral-400 mt-1">{activeCourse.note}</div>}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <CourseModal open={modalOpen} initial={editing} onClose={()=>setModalOpen(false)} onSave={handleSave} />

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 pb-8 text-xs text-neutral-500">
        <div className="mt-6">資料會自動儲存在瀏覽器（localStorage）。如需更多欄位（必修/選修/通識領域、學程門檻）可再擴充。</div>
      </footer>
    </div>
  );
}
