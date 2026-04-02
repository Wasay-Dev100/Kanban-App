import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabaseClient.js';
import Board from './components/Board.jsx';
import { fetchTasks, createTask, updateTaskStatus, updateTaskDueDate, deleteTask, updateTaskArchived } from './api/tasks.js';
import { fetchLabels, createLabel, fetchTaskLabels, assignLabelToTask, removeLabelFromTask } from './api/labels.js';
import { fetchMembers, createMember } from './api/members.js';
import { logActivity } from './api/activity.js';
import TaskPanel from './components/TaskPanel.jsx';

export default function App() {
	const [sessionReady, setSessionReady] = useState(false);
	const [error, setError] = useState(null);
	const [loading, setLoading] = useState(false);
	const [tasks, setTasks] = useState([]);
	const [newTitle, setNewTitle] = useState('');
	const [labels, setLabels] = useState([]);
	const [taskIdToLabels, setTaskIdToLabels] = useState({});
	const [filterLabelId, setFilterLabelId] = useState('');
	const [searchText, setSearchText] = useState('');
	const [showArchived, setShowArchived] = useState(false);
	const [members, setMembers] = useState([]);
	const [newMemberName, setNewMemberName] = useState('');
	const [newMemberColor, setNewMemberColor] = useState('#0ea5e9');
	const [openTaskId, setOpenTaskId] = useState(null);

	useEffect(() => {
		function onOpen(e) {
			setOpenTaskId(e.detail?.taskId || null);
		}
		window.addEventListener('open-task', onOpen);
		return () => window.removeEventListener('open-task', onOpen);
	}, []);

	useEffect(() => {
		let cancelled = false;
		async function ensureAnonSession() {
			try {
				// Try to get an existing session
				let { data, error } = await supabase.auth.getSession();
				if (error) throw error;
				// If none, sign in anonymously
				if (!data.session) {
					const { data: signInData, error: signInError } = await supabase.auth.signInAnonymously();
					if (signInError) throw signInError;
					data = signInData;
				}
				// Verify we actually have a session before proceeding
				const hasSession = !!data?.session?.user?.id;
				if (!cancelled) setSessionReady(hasSession);
			} catch (e) {
				if (!cancelled) setError(e.message || 'Auth error');
			}
		}
		ensureAnonSession();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			if (!sessionReady) return;
			setLoading(true);
			try {
				const [data, lbls, taskLbls, mbs] = await Promise.all([fetchTasks(), fetchLabels(), fetchTaskLabels(), fetchMembers()]);
				if (!cancelled) {
					setTasks(data);
					setLabels(lbls);
					setMembers(mbs);
					// build mapping
					const map = {};
					for (const tl of taskLbls) {
						if (!map[tl.task_id]) map[tl.task_id] = [];
						const label = lbls.find((l) => l.id === tl.label_id);
						if (label) map[tl.task_id].push(label);
					}
					setTaskIdToLabels(map);
				}
			} catch (e) {
				if (!cancelled) setError(e.message || 'Failed to load tasks');
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		load();
		return () => {
			cancelled = true;
		};
	}, [sessionReady]);

	async function handleCreateTask(e) {
		e.preventDefault();
		if (!sessionReady) {
			setError('Auth session not ready. Please wait a moment and try again.');
			return;
		}
		if (!newTitle.trim()) return;
		const optimistic = {
			id: `optimistic-${Date.now()}`,
			title: newTitle.trim(),
			status: 'todo',
		};
		setTasks((prev) => [...prev, optimistic]);
		setNewTitle('');
		try {
			const inserted = await createTask({ title: optimistic.title });
			setTasks((prev) => prev.map((t) => (t.id === optimistic.id ? inserted : t)));
			await logActivity({ task_id: inserted.id, type: 'created', details: { title: inserted.title } });
		} catch (e) {
			setError(e.message || 'Failed to create task');
			setTasks((prev) => prev.filter((t) => t.id !== optimistic.id));
		}
	}

	async function handleMove(taskId, newStatus) {
		// optimistic move
		const before = tasks;
		setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
		try {
			await updateTaskStatus({ id: taskId, status: newStatus });
			await logActivity({ task_id: taskId, type: 'status_changed', details: { status: newStatus } });
		} catch (e) {
			setError(e.message || 'Failed to update task');
			// rollback
			setTasks(before);
		}
	}

	const [newLabelName, setNewLabelName] = useState('');
	const [newLabelColor, setNewLabelColor] = useState('#6366f1');
	async function handleCreateLabel(e) {
		e.preventDefault();
		if (!newLabelName.trim()) return;
		try {
			const created = await createLabel({ name: newLabelName.trim(), color: newLabelColor });
			setLabels((prev) => [...prev, created]);
			setNewLabelName('');
		} catch (e) {
			setError(e.message || 'Failed to create label');
		}
	}

	async function handleAssignLabelDirect(taskId, labelId) {
		const label = labels.find((l) => l.id === labelId);
		if (!label) return;
		try {
			await assignLabelToTask({ task_id: taskId, label_id: labelId });
			setTaskIdToLabels((prev) => {
				const next = { ...prev };
				next[taskId] = [...(next[taskId] || []), label];
				return next;
			});
			await logActivity({ task_id: taskId, type: 'label_added', details: { label: label.name } });
		} catch (e) {
			setError(e.message || 'Failed to assign label');
		}
	}

	async function handleRemoveTaskLabel(taskId, labelId) {
		try {
			await removeLabelFromTask({ task_id: taskId, label_id: labelId });
			setTaskIdToLabels((prev) => {
				const next = { ...prev };
				next[taskId] = (next[taskId] || []).filter((l) => l.id !== labelId);
				return next;
			});
			const name = labels.find((l) => l.id === labelId)?.name;
			if (name) await logActivity({ task_id: taskId, type: 'label_removed', details: { label: name } });
		} catch (e) {
			setError(e.message || 'Failed to remove label');
		}
	}

	async function handleDueDateChange(taskId, newDate) {
		// optimistic update
		const before = tasks;
		setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, due_date: newDate } : t)));
		try {
			await updateTaskDueDate({ id: taskId, due_date: newDate });
			await logActivity({ task_id: taskId, type: 'due_changed', details: { due_date: newDate } });
		} catch (e) {
			setError(e.message || 'Failed to update due date');
			setTasks(before);
		}
	}

	const filteredTasks = tasks.filter((t) => {
		// filter by archived flag
		if (showArchived ? t.archived !== true : t.archived === true) return false;
		if (filterLabelId) {
			const labelsForTask = taskIdToLabels[t.id] || [];
			const has = labelsForTask.some((l) => l.id === filterLabelId);
			if (!has) return false;
		}
		if (searchText.trim()) {
			if (!t.title.toLowerCase().includes(searchText.toLowerCase())) return false;
		}
		return true;
	});

	const totalTasks = tasks.length;
	const doneCount = tasks.filter((t) => t.status === 'done').length;
	const overdueCount = tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date(new Date().toDateString())).length;

	return (
		<>
		<div className="container" style={{ fontFamily: 'system-ui, Segoe UI, Arial, sans-serif' }}>
			<h1 className="title">Kanban Task Board</h1>
			{!sessionReady && !error && <p>Creating guest session…</p>}
			{error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
			{sessionReady && !error && (
				<>
					<div className="toolbar" aria-label="Board summary">
						<span className="chip chip--total">Total: {totalTasks}</span>
						<span className="chip chip--done">Done: {doneCount}</span>
						<span className={`chip chip--overdue${overdueCount > 0 ? '' : ''}`}>
							Overdue: {overdueCount}
						</span>
					</div>
					<form onSubmit={handleCreateTask} className="toolbar">
						<input
							type="text"
							placeholder="New task title"
							value={newTitle}
							onChange={(e) => setNewTitle(e.target.value)}
							className="input"
							style={{ minWidth: 320 }}
						/>
						<button type="submit" className="btn btn-primary" aria-label="Add Task">Add Task</button>
						<input
							type="text"
							placeholder="Search title…"
							value={searchText}
							onChange={(e) => setSearchText(e.target.value)}
							className="input"
							aria-label="Search tasks"
							style={{ minWidth: 220 }}
						/>
					</form>
					<div className="toolbar" style={{ marginBottom: 16 }}>
						<label className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
							<input
								type="checkbox"
								checked={showArchived}
								onChange={(e) => setShowArchived(e.target.checked)}
								aria-label="Show archived"
							/>
							Show archived
						</label>
						<form className="toolbar" onSubmit={handleCreateLabel}>
							<input
								type="text"
								placeholder="New label"
								value={newLabelName}
								onChange={(e) => setNewLabelName(e.target.value)}
								className="input"
								aria-label="New label name"
							/>
							<input
								type="color"
								value={newLabelColor}
								onChange={(e) => setNewLabelColor(e.target.value)}
								aria-label="Label color"
								title="Pick label color"
								className="color-swatch"
							/>
							<button type="submit" className="btn btn-primary" aria-label="Create label">Add Label</button>
							<select
								value={filterLabelId}
								onChange={(e) => setFilterLabelId(e.target.value)}
								className="select"
								aria-label="Filter by label"
							>
								<option value="">All labels</option>
								{labels.map((l) => (
									<option key={l.id} value={l.id}>{l.name}</option>
								))}
							</select>
						</form>
						<form className="toolbar" onSubmit={async (e) => {
							e.preventDefault();
							if (!newMemberName.trim()) return;
							try {
								const created = await createMember({ name: newMemberName.trim(), color: newMemberColor });
								setMembers((prev) => [...prev, created]);
								setNewMemberName('');
							} catch (err) {
								setError(err.message || 'Failed to create member');
							}
						}}>
							<input
								type="text"
								placeholder="New member"
								value={newMemberName}
								onChange={(e) => setNewMemberName(e.target.value)}
								className="input"
								aria-label="New member name"
							/>
							<input
								type="color"
								value={newMemberColor}
								onChange={(e) => setNewMemberColor(e.target.value)}
								aria-label="Member color"
								title="Pick member color"
								className="color-swatch"
							/>
							<button type="submit" className="btn btn-primary" aria-label="Create member">Add Member</button>
						</form>
					</div>
					{loading ? (
						<p>Loading tasks…</p>
					) : (
						<Board
							tasks={filteredTasks}
							onMove={handleMove}
							taskIdToLabels={taskIdToLabels}
							onRemoveTaskLabel={handleRemoveTaskLabel}
							onPickDueDate={handleDueDateChange}
							onAssignLabelClick={() => {}}
							labels={labels}
							onAssignLabelDirect={handleAssignLabelDirect}
							onDueDateChange={handleDueDateChange}
							onDeleteTask={async (taskId) => {
								const ok = window.confirm('Delete this task? This cannot be undone.');
								if (!ok) return;
								const before = tasks;
								setTasks((prev) => prev.filter((t) => t.id !== taskId));
								try {
									await logActivity({ task_id: taskId, type: 'deleted', details: {} });
									await deleteTask({ id: taskId });
									// also drop mapping if present
									setTaskIdToLabels((prev) => {
										const next = { ...prev };
										delete next[taskId];
										return next;
									});
								} catch (e) {
									setError(e.message || 'Failed to delete task');
									setTasks(before);
								}
							}}
							onArchiveTask={async (taskId) => {
								const before = tasks;
								setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, archived: true } : t)));
								try {
									await updateTaskArchived({ id: taskId, archived: true });
									await logActivity({ task_id: taskId, type: 'archived', details: {} });
								} catch (e) {
									setError(e.message || 'Failed to archive task');
									setTasks(before);
								}
							}}
							onRestoreTask={async (taskId) => {
								const before = tasks;
								setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, archived: false } : t)));
								try {
									await updateTaskArchived({ id: taskId, archived: false });
									await logActivity({ task_id: taskId, type: 'restored', details: {} });
								} catch (e) {
									setError(e.message || 'Failed to restore task');
									setTasks(before);
								}
							}}
							showArchived={showArchived}
							members={members}
							onAssignMember={async (taskId, memberId) => {
								const before = tasks;
								setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, assignee_id: memberId || null } : t)));
								try {
									await (await import('./api/tasks.js')).updateTaskAssignee({ id: taskId, assignee_id: memberId || null });
									const name = members.find((m) => m.id === memberId)?.name || null;
									await logActivity({ task_id: taskId, type: 'assignee_changed', details: { assignee: name } });
								} catch (e) {
									setError(e.message || 'Failed to change assignee');
									setTasks(before);
								}
							}}
						/>
					)}
				</>
			)}
		</div>
		{openTaskId ? (
			<TaskPanel
				task={tasks.find((t) => t.id === openTaskId) || null}
				onClose={() => setOpenTaskId(null)}
			/>
		) : null}
		</>
	);
}

