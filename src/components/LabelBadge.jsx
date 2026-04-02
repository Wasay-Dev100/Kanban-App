import React from 'react';

export default function LabelBadge({ name, color = '#6366f1', onRemove }) {
	return (
		<span
			style={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 6,
				background: `${color}22`,
				color,
				border: `1px solid ${color}66`,
				borderRadius: 999,
				padding: '2px 8px',
				fontSize: 12,
			}}
		>
			{name}
			{onRemove ? (
				<button
					onClick={onRemove}
					aria-label="Remove label"
					style={{ border: 'none', background: 'transparent', color, cursor: 'pointer' }}
				>
					×
				</button>
			) : null}
		</span>
	);
}

