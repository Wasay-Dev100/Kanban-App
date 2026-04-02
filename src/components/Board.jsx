import React from 'react';
import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors, closestCorners } from '@dnd-kit/core';
import Column from './Column.jsx';

function groupByStatus(tasks) {
	const groups = {
		todo: [],
		in_progress: [],
		in_review: [],
		done: [],
	};
	for (const t of tasks) {
		if (groups[t.status]) groups[t.status].push(t);
	}
	return groups;
}

export default function Board({
	tasks,
	onMove,
	taskIdToLabels,
	onRemoveTaskLabel,
	onPickDueDate,
	onAssignLabelClick,
	labels,
	onAssignLabelDirect,
	onDueDateChange,
	onDeleteTask,
	onArchiveTask,
	onRestoreTask,
	showArchived,
	members,
	onAssignMember,
}) {
	const groups = groupByStatus(tasks || []);
	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
		useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } })
	);

	function handleDragEnd(event) {
		const { active, over } = event;
		if (!active || !over) return;
		const taskId = active.id;
		const targetStatus = over.id; // over.id is one of the column ids
		if (!['todo', 'in_progress', 'in_review', 'done'].includes(targetStatus)) return;
		onMove?.(String(taskId), targetStatus);
	}

	return (
		<DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
			<div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
				<Column
					id="todo"
					title="To Do"
					tasks={groups.todo}
					taskIdToLabels={taskIdToLabels}
					onRemoveTaskLabel={onRemoveTaskLabel}
					onPickDueDate={onPickDueDate}
					onAssignLabelClick={onAssignLabelClick}
					labels={labels}
					onAssignLabelDirect={onAssignLabelDirect}
					onDueDateChange={onDueDateChange}
					onDeleteTask={onDeleteTask}
					onArchiveTask={onArchiveTask}
					onRestoreTask={onRestoreTask}
					showArchived={showArchived}
					members={members}
					onAssignMember={onAssignMember}
				/>
				<Column
					id="in_progress"
					title="In Progress"
					tasks={groups.in_progress}
					taskIdToLabels={taskIdToLabels}
					onRemoveTaskLabel={onRemoveTaskLabel}
					onPickDueDate={onPickDueDate}
					onAssignLabelClick={onAssignLabelClick}
					labels={labels}
					onAssignLabelDirect={onAssignLabelDirect}
					onDueDateChange={onDueDateChange}
					onDeleteTask={onDeleteTask}
					onArchiveTask={onArchiveTask}
					onRestoreTask={onRestoreTask}
					showArchived={showArchived}
					members={members}
					onAssignMember={onAssignMember}
				/>
				<Column
					id="in_review"
					title="In Review"
					tasks={groups.in_review}
					taskIdToLabels={taskIdToLabels}
					onRemoveTaskLabel={onRemoveTaskLabel}
					onPickDueDate={onPickDueDate}
					onAssignLabelClick={onAssignLabelClick}
					labels={labels}
					onAssignLabelDirect={onAssignLabelDirect}
					onDueDateChange={onDueDateChange}
					onDeleteTask={onDeleteTask}
					onArchiveTask={onArchiveTask}
					onRestoreTask={onRestoreTask}
					showArchived={showArchived}
					members={members}
					onAssignMember={onAssignMember}
				/>
				<Column
					id="done"
					title="Done"
					tasks={groups.done}
					taskIdToLabels={taskIdToLabels}
					onRemoveTaskLabel={onRemoveTaskLabel}
					onPickDueDate={onPickDueDate}
					onAssignLabelClick={onAssignLabelClick}
					labels={labels}
					onAssignLabelDirect={onAssignLabelDirect}
					onDueDateChange={onDueDateChange}
					onDeleteTask={onDeleteTask}
					onArchiveTask={onArchiveTask}
					onRestoreTask={onRestoreTask}
					showArchived={showArchived}
					members={members}
					onAssignMember={onAssignMember}
				/>
			</div>
		</DndContext>
	);
}

