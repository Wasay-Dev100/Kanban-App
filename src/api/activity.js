import { supabase } from '../lib/supabaseClient.js';
import { getCurrentUserId } from './tasks.js';

export async function logActivity({ task_id, type, details = {} }) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const { error } = await supabase
		.from('task_activity')
		.insert({ task_id, user_id: userId, type, details });
	if (error) throw error;
	return true;
}

export async function fetchActivity(taskId) {
	try {
		const { data, error } = await supabase
			.from('task_activity')
			.select('*')
			.eq('task_id', taskId)
			.order('created_at', { ascending: false });
		if (error) throw error;
		return data ?? [];
	} catch {
		return [];
	}
}

