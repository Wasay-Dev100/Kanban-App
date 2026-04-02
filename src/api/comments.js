import { supabase } from '../lib/supabaseClient.js';
import { getCurrentUserId } from './tasks.js';

export async function fetchComments(taskId) {
	try {
		const { data, error } = await supabase
			.from('comments')
			.select('*')
			.eq('task_id', taskId)
			.order('created_at', { ascending: true });
		if (error) throw error;
		return data ?? [];
	} catch {
		return [];
	}
}

export async function addComment(taskId, body) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const { data, error } = await supabase
		.from('comments')
		.insert({ task_id: taskId, user_id: userId, body })
		.select('*')
		.single();
	if (error) throw error;
	return data;
}

