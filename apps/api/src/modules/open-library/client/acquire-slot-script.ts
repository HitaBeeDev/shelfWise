export const SLOT_KEY = "openlibrary:v1:next-slot";
export const COOL_KEY = "openlibrary:v1:cool-down";

/**
 * KEYS: next free slot (ms), cool-down. ARGV: interval ms, max wait ms. Returns the wait in
 * ms, or -1 (nothing booked) when it's too long.
 */
export const ACQUIRE = `
local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
local slot = math.max(now, tonumber(redis.call('GET', KEYS[1]) or '0'))
local cool = redis.call('PTTL', KEYS[2])
if cool > 0 then slot = math.max(slot, now + cool) end
local wait = slot - now
if wait > tonumber(ARGV[2]) then return -1 end
redis.call('SET', KEYS[1], slot + tonumber(ARGV[1]), 'PX', 60000)
return wait
`;
