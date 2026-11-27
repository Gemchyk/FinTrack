import React from 'react';
import styles from './Toggle.module.scss';

interface Props {
  checked: boolean;
  onChange: () => void;
  variant?: 'lang' | 'theme';
}

const Toggle = ({ checked, onChange, variant = 'lang' }: Props) => {
  return (
    <label className={`${styles.toggle} ${styles[variant]}`}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={checked}
        onChange={onChange}
      />
      <span className={styles.knob} />
    </label>
  );
};

export default Toggle;
