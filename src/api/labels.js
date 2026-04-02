import { supabase } from '../lib/supabaseClient.js';
import { getCurrentUserId } from './tasks.js';

export async function fetchLabels() {
	try {
		const { data, error } = await supabase.from('labels').select('*').order('name', { ascending: true });
		if (error) throw error;
		return data ?? [];
	} catch (e) {
		// Table might not exist yet; return empty to avoid breaking UI
		return [];
	}
}

export async function createLabel({ name, color = '#6366f1' }) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const { data, error } = await supabase.from('labels').insert({ name, color, user_id: userId }).select('*').single();
	if (error) throw error;
	return data;
}

export async function fetchTaskLabels() {
	try {
		const { data, error } = await supabase.from('task_labels').select('*');
		if (error) throw error;
		return data ?? [];
	} catch (e) {
		return [];
	}
}

export async function assignLabelToTask({ task_id, label_id }) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const { error } = await supabase.from('task_labels').insert({ task_id, label_id, user_id: userId });
	if (error) throw error;
	return true;
}

export async function removeLabelFromTask({ task_id, label_id }) {
	const { error } = await supabase.from('task_labels').delete().match({ task_id, label_id });
	if (error) throw error;
	return true;
}

