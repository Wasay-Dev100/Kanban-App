import React, { useEffect, useState } from 'react';
import { fetchComments, addComment } from '../api/comments.js';
import { fetchActivity } from '../api/activity.js';

export default function TaskPanel({ task, onClose }) {
	const [comments, setComments] = useState([]);
	const [activity, setActivity] = useState([]);
	const [commentText, setCommentText] = useState('');
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			if (!task) return;
			setLoading(true);
			try {
				const [c, a] = await Promise.all([fetchComments(task.id), fetchActivity(task.id)]);
				if (!cancelled) {
					setComments(c);
					setActivity(a);
				}
			} catch (e) {
				if (!cancelled) setError(e.message || 'Failed to load details');
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		load();
		return () => {
			cancelled = true;
		};
	}, [task?.id]);

	async function handleAddComment(e) {
		e.preventDefault();
		if (!commentText.trim()) return;
		const optimistic = {
			id: `optimistic-${Date.now()}`,
			task_id: task.id,
			body: commentText.trim(),
			created_at: new Date().toISOString(),
		};
		setComments((prev) => [...prev, optimistic]);
		setCommentText('');
		try {
			const saved = await addComment(task.id, optimistic.body);
			setComments((prev) => prev.map((c) => (c.id === optimistic.id ? saved : c)));
		} catch (e) {
			setError(e.message || 'Failed to add comment');
			setComments((prev) => prev.filter((c) => c.id !== optimistic.id));
		}
	}

	if (!task) return null;
	return (
		<div
			role="dialog"
			aria-modal="true"
			style={{
				position: 'fixed',
				inset: 0,
				background: 'rgba(0,0,0,0.3)',
				display: 'flex',
				justifyContent: 'flex-end',
				zIndex: 50,
			}}
			onClick={onClose}
		>
			<div
				className="panel"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="panel-header">
					<h2 style={{ margin: 0 }}>{task.title}</h2>
					<button onClick={onClose} aria-label="Close" className="btn">Close</button>
				</div>
				{error && <p style={{ color: 'crimson' }}>Error: {error}</p>}
				{loading ? <p>Loading…</p> : null}
				<div style={{ display: 'grid', gap: 16 }}>
					<section>
						<h3 style={{ margin: '8px 0' }}>Comments</h3>
						{comments.length === 0 ? <p style={{ color: 'var(--text)' }}>No comments yet.</p> : (
							<ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
								{comments.map((c) => (
									<li key={c.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
										<div style={{ fontSize: 14, color: 'var(--text)' }}>{new Date(c.created_at).toLocaleString()}</div>
										<div style={{ marginTop: 4 }}>{c.body}</div>
									</li>
								))}
							</ul>
						)}
						<form onSubmit={handleAddComment} style={{ display: 'grid', gap: 8, marginTop: 8 }}>
							<textarea
								rows={3}
								placeholder="Write a comment…"
								value={commentText}
								onChange={(e) => setCommentText(e.target.value)}
								className="textarea"
							/>
							<div>
								<button type="submit" className="btn btn-primary" aria-label="Add comment">Add Comment</button>
							</div>
						</form>
					</section>
					<section>
						<h3 style={{ margin: '8px 0' }}>Activity</h3>
						{activity.length === 0 ? <p style={{ color: 'var(--text)' }}>No recent activity.</p> : (
							<ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
								{activity.map((a) => (
									<li key={a.id} style={{ borderLeft: '3px solid var(--border)', paddingLeft: 8 }}>
										<div style={{ fontSize: 14, color: 'var(--text)' }}>{new Date(a.created_at).toLocaleString()}</div>
										<div style={{ fontWeight: 600 }}>{a.type}</div>
										{a.details ? <pre style={{ background: 'var(--code-bg)', padding: 8, borderRadius: 6, overflowX: 'auto' }}>{JSON.stringify(a.details, null, 2)}</pre> : null}
									</li>
								))}
							</ul>
						)}
					</section>
				</div>
			</div>
		</div>
	);
}

