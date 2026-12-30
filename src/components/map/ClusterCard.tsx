import { View, Text, TouchableOpacity, Pressable } from 'react-native';
import { BlurView } from 'expo-blur';
import UserAvatar from '@/components/UserAvatar';
import { XIcon } from '@/components/ui/icons';
import { COLORS } from '@/config/constants';
import useTabBarHeight from '@/components/ui/useTabBarHeight';
import type { MapEntity } from '@/types';

interface ClusterCardProps {
  entity: MapEntity;
  onClose: () => void;
  onOpenGroupChat: (entity: MapEntity) => void;
}

const FACEPILE_MAX = 5;

export default function ClusterCard({
  entity,
  onClose,
  onOpenGroupChat,
}: ClusterCardProps) {
  const tabBarHeight = useTabBarHeight();
  const friends = entity.friends;
  const count = friends.length;
  const named = !!entity.groupChat;
  const fixed = entity.groupChat?.fixed === true;
  const title = entity.groupChat?.name ?? deriveClusterTitle(entity);
  const shown = friends.slice(0, FACEPILE_MAX);
  const overflow = Math.max(0, count - FACEPILE_MAX);
  const member = count === 1 ? 'member' : 'members';
  const description = fixed
    ? `This group's spot · ${count} ${member}. Always on the map here.`
    : named
    ? `${count} friends from this group are here.`
    : `${count} friends are gathered nearby.`;
  const badgeLabel = named ? 'GROUP' : 'CLUSTER';

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: tabBarHeight + 16,
        alignItems: 'center',
        zIndex: 60,
      }}
    >
      <BlurView
        tint="dark"
        intensity={50}
        style={{
          width: '100%',
          maxWidth: 380,
          backgroundColor: 'rgba(15, 17, 21, 0.85)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.08)',
          borderRadius: 20,
          padding: 16,
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.35,
          shadowRadius: 16,
          elevation: 12,
        }}
      >
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              color: COLORS.signal,
              fontSize: 16,
              fontWeight: '800',
              flexShrink: 1,
            }}
          >
            {title}
          </Text>
          <View
            style={{
              backgroundColor: 'rgba(46, 92, 255, 0.2)',
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text
              style={{
                color: COLORS.signal,
                fontSize: 11,
                fontWeight: '900',
                letterSpacing: 1,
              }}
            >
              {badgeLabel}
            </Text>
          </View>
          <View style={{ flex: 1 }} />
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={{ padding: 2 }}
            accessibilityLabel="Close cluster card"
          >
            <XIcon size={18} color="#9CA3AF" />
          </Pressable>
        </View>

        {/* Facepile */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          {shown.map((friend, i) => (
            <View
              key={friend.userId}
              style={{
                marginLeft: i === 0 ? 0 : -10,
                borderWidth: 2,
                borderColor: COLORS.void,
                borderRadius: 20,
              }}
            >
              <UserAvatar
                displayName={friend.displayName}
                avatarUrl={friend.avatarUrl}
                size="sm"
                tint={friend.signal ? 'rose' : 'signal'}
              />
            </View>
          ))}
          {overflow > 0 && (
            <View
              style={{
                marginLeft: -10,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 2,
                borderColor: COLORS.void,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: COLORS.fog, fontSize: 11, fontWeight: '700' }}>
                +{overflow}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        <Text
          style={{
            color: '#9CA3AF',
            fontSize: 11,
            marginBottom: 12,
          }}
        >
          {description}
        </Text>

        {/* CTA */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onOpenGroupChat(entity)}
          style={{
            backgroundColor: COLORS.signal,
            borderRadius: 14,
            paddingVertical: 12,
            alignItems: 'center',
            shadowColor: COLORS.signal,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 10,
          }}
        >
          <Text
            style={{
              color: COLORS.fog,
              fontSize: 13,
              fontWeight: '900',
              letterSpacing: 0.3,
            }}
          >
            Open Group Chat
          </Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

function deriveClusterTitle(entity: MapEntity): string {
  // Every member inside a same-named spot → name the place. Spot snapshots
  // are always the owner's OWN spot (ids never match across users), so
  // name+emoji equality is the strongest "same place" signal available.
  const first = entity.friends[0];
  if (!first) return 'Friends Nearby';
  const spot = first.spot;
  if (
    spot &&
    entity.friends.every(
      (f) => f.spot?.name === spot.name && f.spot?.emoji === spot.emoji
    )
  ) {
    return `${spot.emoji} At ${spot.name}`;
  }
  return `${entity.friends.length} Friends Nearby`;
}
