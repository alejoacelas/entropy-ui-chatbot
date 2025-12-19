'use client';

import { MapPinIcon, UsersIcon } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

interface OrganizationContextBarProps {
  location?: string;
  teamSize?: string;
  organizationType?: string[];
  onEdit: () => void;
}

export function OrganizationContextBar({
  location,
  teamSize,
  organizationType,
  onEdit,
}: OrganizationContextBarProps) {
  const hasContext = location || teamSize || (organizationType && organizationType.length > 0);

  // Truncate location to 25 characters
  const truncateLocation = (loc: string) => {
    if (loc.length > 25) {
      return loc.substring(0, 25) + '...';
    }
    return loc;
  };

  // Format organization types: show first, then count if multiple
  const formatOrgTypes = () => {
    if (!organizationType || organizationType.length === 0) {
      return null;
    }

    const first = organizationType[0];
    const remaining = organizationType.length - 1;

    if (remaining > 0) {
      return (
        <span className="inline-flex items-center gap-1">
          <span>{first}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-[#9CA3AF] cursor-help">+{remaining}</span>
            </TooltipTrigger>
            <TooltipContent>
              <ul className="list-none p-0 m-0">
                {organizationType.slice(1).map((type, i) => (
                  <li key={i}>{type}</li>
                ))}
              </ul>
            </TooltipContent>
          </Tooltip>
        </span>
      );
    }

    return <span>{first}</span>;
  };

  return (
    <div
      onClick={onEdit}
      className="w-full px-3 py-2 border-b bg-[#FAFAFA] hover:bg-[#F0F0F0] cursor-pointer transition-colors flex items-center justify-between"
      style={{
        height: '40px',
        borderColor: '#E5E5E5',
      }}
    >
      {hasContext ? (
        <>
          <div
            className="flex items-center gap-1 text-[13px] overflow-hidden"
            style={{ color: '#374151' }}
          >
            {/* Location */}
            {location ? (
              <span className="flex items-center gap-1">
                <MapPinIcon size={14} className="flex-shrink-0" />
                <span>{truncateLocation(location)}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[#6B7280]">
                <MapPinIcon size={14} className="flex-shrink-0" />
                <span>Jurisdiction not set</span>
              </span>
            )}

            <span className="text-[#9CA3AF] mx-1">·</span>

            {/* Team Size */}
            {teamSize ? (
              <span className="flex items-center gap-1">
                <UsersIcon size={14} className="flex-shrink-0" />
                <span>{teamSize}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[#6B7280]">
                <UsersIcon size={14} className="flex-shrink-0" />
                <span>Org size not set</span>
              </span>
            )}

            <span className="text-[#9CA3AF] mx-1">·</span>

            {/* Organization Type */}
            {organizationType && organizationType.length > 0 ? (
              formatOrgTypes()
            ) : (
              <span className="text-[#6B7280]">Type not set</span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="text-[13px] font-medium hover:underline flex-shrink-0 ml-4"
            style={{ color: '#2563EB' }}
          >
            Edit
          </button>
        </>
      ) : (
        <>
          <span className="text-[13px]" style={{ color: '#6B7280' }}>
            Set up your organization context to get personalized guidance
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="text-[13px] font-medium hover:underline flex-shrink-0 ml-4"
            style={{ color: '#2563EB' }}
          >
            Set up
          </button>
        </>
      )}
    </div>
  );
}
