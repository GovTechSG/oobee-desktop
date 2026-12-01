import services from "../../services";
import { useTranslation } from "../../i18n";

const UserDetailsForm = ({
  formID,
  name,
  email,
  setName,
  setEmail,
  handleOnSubmit,
  nameInputErrorMessage,
  emailInputErrorMessage,
  setNameInputErrorMessage,
  setEmailInputErrorMessage,
  isOnboarding,
}) => {
  const { t } = useTranslation();
  const userFormClassName = isOnboarding
    ? "user-form fade-in-left"
    : "user-form";

  const validateName = () => {
    if (!services.isValidName(name)) {
      setNameInputErrorMessage(t("userForm.invalidName"));
      return false;
    }

    return true;
  };

  const validateEmail = () => {
    if (!services.isValidEmail(email)) {
      setEmailInputErrorMessage(t("userForm.invalidEmail"));
      return false;
    }

    return true;
  };

  const onHandleNameChange = (e) => {
    setNameInputErrorMessage(null);
    setName(e.target.value);
  };

  const onHandleEmailChange = (e) => {
    setEmailInputErrorMessage(null);
    setEmail(e.target.value);
  };

  const onSubmitHandler = (e) => {
    e.preventDefault();

    const validated = validateName() && validateEmail();

    if (!validated) return;

    handleOnSubmit();
  };

  return (
    <div className={userFormClassName}>
      <form id={formID} onSubmit={onSubmitHandler}>
        <div className="user-form-field">
          <label className="user-form-label" htmlFor="name">
            {t("userForm.name")}
          </label>
          <input
            className="user-form-input"
            type="text"
            id="name"
            value={name}
            onChange={onHandleNameChange}
            onBlur={validateName}
            aria-describedby="invalid-name-error"
            aria-invalid={!!nameInputErrorMessage}
          ></input>
        </div>
        <div className="user-form-error error-text" id="invalid-name-error">
          {nameInputErrorMessage}
        </div>
        <div className="user-form-field">
          <label className="user-form-label" htmlFor="email">
            {t("userForm.workEmail")}
          </label>
          <input
            className="user-form-input"
            type="text"
            id="email"
            value={email}
            onChange={onHandleEmailChange}
            onBlur={validateEmail}
            aria-describedby="invalid-email-error"
            aria-invalid={!!emailInputErrorMessage}
          ></input>
        </div>
        <div className="user-form-error error-text" id="invalid-email-error">
          {emailInputErrorMessage}
        </div>
      </form>
    </div>
  );
};

export default UserDetailsForm;