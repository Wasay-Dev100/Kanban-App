import React from 'react';
import { useDraggable } from '@dnd-kit/core';

export default function DraggableCard({ id, children }) {
	const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
	const style = {
		transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
		opacity: isDragging ? 0.6 : 1,
		cursor: 'grab',
	};
	return (
		<div ref={setNodeRef} style={style} className="card" {...listeners} {...attributes}>
			{children}
		</div>
	);
}

