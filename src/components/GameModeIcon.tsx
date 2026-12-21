import React from 'react';
import {
  Box,
  Clapperboard,
  Compass,
  MessageCircle,
  Search,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import type { GameModeId } from '../engine/gamesCatalog';

interface GameModeIconProps {
  modeId: GameModeId;
  className?: string;
}

export const GameModeIcon: React.FC<GameModeIconProps> = ({
  modeId,
  className = 'w-6 h-6',
}) => {
  switch (modeId) {
    case 'town':
      return <Compass className={className} />;
    case 'talk':
      return <MessageCircle className={className} />;
    case 'multiplayer':
      return <Users className={className} />;
    case 'lab':
      return <Box className={className} />;
    case 'detective':
      return <Search className={className} />;
    case 'alphabet':
      return <Sparkles className={className} />;
    case 'cinema':
      return <Clapperboard className={className} />;
    case 'gambit':
      return <Zap className={className} />;
    case 'meowthon':
      return <Trophy className={className} />;
  }
};
