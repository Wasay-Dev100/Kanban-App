import React from 'react';
import DroppableColumn from './DroppableColumn.jsx';
import DraggableCard from './DraggableCard.jsx';
import LabelBadge from './LabelBadge.jsx';

function dueBadge(dueDate) {
	if (!dueDate) return null;
	const today = new Date();
	const date = new Date(dueDate);
	const ms = date.setHours(0,0,0,0) - today.setHours(0,0,0,0);
	const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
	let color = '#10b981'; // green
	let text = 'Due later';
	if (days < 0) { color = '#ef4444'; text = 'Overdue'; }
	else if (days === 0) { color = '#f59e0b'; text = 'Due today'; }
	else if (days <= 3) { color = '#f59e0b'; text = `Due in ${days}d`; }
	return (
		<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: `${color}22`, color, border: `1px solid ${color}66`, borderRadius: 999, padding: '2px 8px', fontSize: 12 }}>
			{text}
		</span>
	);
}

export default function Column({
	id,
	title,
	tasks = [],
	taskIdToLabels = {},
	onRemoveTaskLabel,
	onPickDueDate,
	onAssignLabelClick,
	labels = [],
	onAssignLabelDirect,
	onDueDateChange,
	onDeleteTask,
	onArchiveTask,
	onRestoreTask,
	showArchived = false,
	members = [],
	onAssignMember,
}) {
	const header = (
		<div className={`col-header col-header--${id}`}>
			<span>{title}</span>
			<span className="col-count">{tasks.length}</span>
		</div>
	);
	return (
		<DroppableColumn id={id} title={title} header={header} variant={id}>
			{tasks.length === 0 ? (
				<div style={{ color: 'var(--text)' }}>No tasks</div>
			) : (
				tasks.map((t) => (
					<DraggableCard key={t.id} id={t.id}>
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
							<button
								onClick={() => window.dispatchEvent(new CustomEvent('open-task', { detail: { taskId: t.id } }))}
								style={{ fontWeight: 600, color: 'var(--text-h)', border: 'none', background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }}
								aria-label={`Open ${t.title}`}
								title="Open details"
							>
								{t.title}
							</button>
							<button
								onClick={() => onDeleteTask?.(t.id)}
								aria-label="Delete task"
								title="Delete task"
								className="btn btn-danger"
								style={{ padding: '4px 8px' }}
							>
								×
							</button>
						</div>
						{t.assignee_id ? (
							<div style={{ fontSize: 12, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
								Assignee:
								{(() => {
									const m = members.find((mm) => mm.id === t.assignee_id);
									if (!m) return <strong>—</strong>;
									return (
										<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
											<span
												aria-hidden="true"
												style={{
													width: 10,
													height: 10,
													borderRadius: '50%',
													background: m.color || '#0ea5e9',
													border: `1px solid ${(m.color || '#0ea5e9')}88`,
													display: 'inline-block',
												}}
											/>
											<strong>{m.name}</strong>
										</span>
									);
								})()}
							</div>
						) : null}
						<div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
							{!showArchived ? (
								<button
									onClick={() => onArchiveTask?.(t.id)}
									aria-label="Archive task"
									title="Archive task"
									className="badge"
								>
									Archive
								</button>
							) : (
								<button
									onClick={() => onRestoreTask?.(t.id)}
									aria-label="Restore task"
									title="Restore task"
									className="badge"
								>
									Restore
								</button>
							)}
						</div>
						{t.description ? <div style={{ fontSize: 14, color: 'var(--text)' }}>{t.description}</div> : null}
						<div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
							{dueBadge(t.due_date)}
							<select
								aria-label="Assign member"
								value={t.assignee_id || ''}
								onChange={(e) => onAssignMember?.(t.id, e.target.value || null)}
								className="badge"
							>
								<option value="">Unassigned</option>
								{members.map((m) => (
									<option key={m.id} value={m.id}>{m.name}</option>
								))}
							</select>
							<select
								aria-label="Select label"
								defaultValue=""
								onChange={(e) => {
									const labelId = e.target.value;
									if (!labelId) return;
									onAssignLabelDirect?.(t.id, labelId);
									e.target.value = '';
								}}
								className="badge"
							>
								<option value="">+ Label</option>
								{labels.map((l) => (
									<option key={l.id} value={l.id}>{l.name}</option>
								))}
							</select>
							<input
								type="date"
								value={t.due_date ? String(t.due_date).slice(0, 10) : ''}
								onChange={(e) => onDueDateChange?.(t.id, e.target.value || null)}
								aria-label="Set due date"
								className="badge"
							/>
						</div>
						{Array.isArray(taskIdToLabels[t.id]) && taskIdToLabels[t.id].length > 0 ? (
							<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
								{taskIdToLabels[t.id].map((lbl) => (
									<LabelBadge
										key={`${t.id}-${lbl.id}`}
										name={lbl.name}
										color={lbl.color}
										onRemove={onRemoveTaskLabel ? () => onRemoveTaskLabel(t.id, lbl.id) : undefined}
									/>
								))}
							</div>
						) : null}
						{/* Comments / Activity panel entry point (toggle handled in parent, simplified here) */}
					</DraggableCard>
				))
			)}
		</DroppableColumn>
	);
}

