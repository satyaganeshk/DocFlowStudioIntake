import React from 'react';

const getColorFromName = (name: string): string => {
  const colors = ['var(--error-main)', 'var(--warning-main)', 'var(--warning-light)', 'var(--error-dark)', 'var(--secondary-main)', 'var(--secondary-dark)', 'var(--info-dark)', 'var(--info-main)', 'var(--success-dark)', 'var(--success-main)', 'var(--success-light)'];

  let hash = 0;
  for (let i = 0; i < name?.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

const getInitials = (name: string): string => {
  const initials = name
    ? name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'UN';
  return initials.length > 2 ? initials.slice(0, 2) : initials;
};

interface DefaultAvatarProps {
  name: string;
}

const DefaultAvatar: React.FC<DefaultAvatarProps> = ({ name }) => {
  const initials = getInitials(name);
  const bgColor = getColorFromName(name);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: '50%',
        backgroundColor: bgColor,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        color: bgColor === 'var(--common-white)' ? 'var(--common-black)' : 'var(--common-white)',
        fontWeight: 'semibold',
        fontSize: 'inherit',
        textTransform: 'uppercase',
        border: 'none',
      }}
    >
      {initials}
    </div>
  );
};

export default DefaultAvatar;
