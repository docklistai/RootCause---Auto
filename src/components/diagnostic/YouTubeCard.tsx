import { Play, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';

function buildSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

interface YouTubeCardProps {
  query: string;
  title: string;
  description?: string;
}

export function YouTubeCard({ query, title, description }: YouTubeCardProps) {
  return (
    <motion.a
      href={buildSearchUrl(query)}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center gap-3 p-2.5 rounded-xl bg-red-500/5 border border-red-500/15 hover:border-red-500/30 transition-all group cursor-pointer"
    >
      {/* Mini thumbnail placeholder */}
      <div className="relative w-14 h-9 rounded-lg bg-slate-800/80 border border-slate-700/40 flex items-center justify-center flex-shrink-0 overflow-hidden">
        <div className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center group-hover:scale-110 transition-transform shadow-md shadow-red-900/40">
          <Play className="w-2.5 h-2.5 text-white fill-current ml-0.5" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-300 leading-snug">{title}</p>
        {description && <p className="text-[10px] text-slate-600 truncate mt-0.5">{description}</p>}
        <div className="flex items-center gap-1 mt-0.5">
          <span className="text-[10px] text-red-400/60 group-hover:text-red-400/90 transition-colors">Watch on YouTube</span>
          <ExternalLink className="w-2 h-2 text-red-400/40 group-hover:text-red-400/70 transition-colors" />
        </div>
      </div>
    </motion.a>
  );
}

interface YouTubeLinkProps {
  query: string;
  label?: string;
}

export function YouTubeLink({ query, label = 'Watch how-to' }: YouTubeLinkProps) {
  return (
    <a
      href={buildSearchUrl(query)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-red-500/8 border border-red-500/15 hover:border-red-500/25 transition-colors group"
    >
      <div className="w-3.5 h-3.5 rounded-sm bg-red-600 flex items-center justify-center flex-shrink-0">
        <Play className="w-1.5 h-1.5 text-white fill-current" />
      </div>
      <span className="text-[11px] text-red-400/70 group-hover:text-red-400 transition-colors">{label}</span>
    </a>
  );
}

/** Build a good search query from a check name + optional vehicle context */
export function buildYouTubeQuery(checkName: string, vehicleContext?: string): string {
  // Clean up and truncate
  const clean = checkName.replace(/[^a-zA-Z0-9\s\-/]/g, '').slice(0, 70);
  return vehicleContext ? `how to ${clean} ${vehicleContext}` : `how to check ${clean}`;
}
