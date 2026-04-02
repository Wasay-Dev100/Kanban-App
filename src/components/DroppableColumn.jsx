import React from 'react';
import { useDroppable } from '@dnd-kit/core';

export default function DroppableColumn({ id, title, children, header, variant }) {
	const { isOver, setNodeRef } = useDroppable({ id });
	return (
		<div ref={setNodeRef} className={`column${isOver ? ' is-over' : ''}${variant ? ` column--${variant}` : ''}`}>
			{header ? header : <h3 style={{ marginTop: 0 }}>{title}</h3>}
			<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>
		</div>
	);
}

