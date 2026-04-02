import { supabase } from '../lib/supabaseClient.js';

export async function getCurrentUserId() {
	const { data, error } = await supabase.auth.getSession();
	if (error) throw error;
	return data.session?.user?.id ?? null;
}

export async function fetchTasks() {
	const { data, error } = await supabase
		.from('tasks')
		.select('*')
		.order('created_at', { ascending: true });
	if (error) throw error;
	return data ?? [];
}

export async function createTask({ title, description = null, priority = null, due_date = null }) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const insert = {
		title,
		status: 'todo',
		user_id: userId,
		description,
		priority,
		due_date,
	};
	const { data, error } = await supabase.from('tasks').insert(insert).select('*').single();
	if (error) throw error;
	return data;
}

export async function updateTaskStatus({ id, status }) {
	const { data, error } = await supabase.from('tasks').update({ status }).eq('id', id).select('*').single();
	if (error) throw error;
	return data;
}

export async function updateTaskDueDate({ id, due_date }) {
	const { data, error } = await supabase.from('tasks').update({ due_date }).eq('id', id).select('*').single();
	if (error) throw error;
	return data;
}

export async function deleteTask({ id }) {
	const { error } = await supabase.from('tasks').delete().eq('id', id);
	if (error) throw error;
	return true;
}

export async function updateTaskArchived({ id, archived }) {
	const { data, error } = await supabase.from('tasks').update({ archived }).eq('id', id).select('*').single();
	if (error) throw error;
	return data;
}

export async function updateTaskAssignee({ id, assignee_id }) {
	const { data, error } = await supabase.from('tasks').update({ assignee_id }).eq('id', id).select('*').single();
	if (error) throw error;
	return data;
}

