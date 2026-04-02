import { supabase } from '../lib/supabaseClient.js';
import { getCurrentUserId } from './tasks.js';

export async function fetchMembers() {
	try {
		const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: true });
		if (error) throw error;
		return data ?? [];
	} catch {
		return [];
	}
}

export async function createMember({ name, color = '#0ea5e9' }) {
	const userId = await getCurrentUserId();
	if (!userId) throw new Error('No authenticated user.');
	const { data, error } = await supabase.from('members').insert({ user_id: userId, name, color }).select('*').single();
	if (error) throw error;
	return data;
}

