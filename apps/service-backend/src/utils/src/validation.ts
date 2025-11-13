const isEmailValid = (email: string) => {
    const regexEmail = /^[A-Z0-9._%+-]+@[A-Z0-9-]+\.[A-Z]{2,4}$/i;
    return regexEmail.test(email);
};


const isValidphonenumber = (contact: string) => {
    const regExContact = /^[6-9]\d{9}$/;
    return regExContact.test(contact);
};


export { isEmailValid, isValidphonenumber };
