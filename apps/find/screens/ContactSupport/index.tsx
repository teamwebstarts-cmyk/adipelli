import React from 'react';

import { ProfileInfoDocumentScreen } from '../Profile/ProfileInfoDocumentScreen';
import { CONTACT_SUPPORT_DOCUMENT } from '../Profile/profileInfoDocumentContent';

const ContactSupportScreen = () => {
  return <ProfileInfoDocumentScreen config={CONTACT_SUPPORT_DOCUMENT} />;
};

export default ContactSupportScreen;
