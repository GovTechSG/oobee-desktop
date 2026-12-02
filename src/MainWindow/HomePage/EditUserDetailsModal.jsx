import { useState } from "react";
import { PolicyLink } from "../../common/constants";
import Modal from "../../common/components/Modal";
import UserDetailsForm from "../../common/components/UserDetailsForm";
import { useTranslation } from "../../i18n";

const EditUserDetailsModal = ({
  id,
  formID,
  showModal,
  initialName,
  initialEmail,
  setShowEditDataModal,
  setUserData,
}) => {
  const { t } = useTranslation();
  const [editedName, setEditedName] = useState(initialName);
  const [editedEmail, setEditedEmail] = useState(initialEmail);
  const [nameInputErrorMessage, setNameInputErrorMessage] = useState(null);
  const [emailInputErrorMessage, setEmailInputErrorMessage] = useState(null);

  const isSubmitDisabled =
    editedName.trim() === "" ||
    editedEmail.trim() === "" ||
    (editedName === initialName && editedEmail === initialEmail) ||
    nameInputErrorMessage ||
    emailInputErrorMessage;

  const handleEditUserData = () => {
    window.services.editUserData({ name: editedName, email: editedEmail });
    setShowEditDataModal(false);
    setUserData((userData) => ({ ...userData, name: editedName, email: editedEmail }))
  };

  const setShowModal = (show) => {
    setEditedEmail(initialEmail);
    setEditedName(initialName);
    setEmailInputErrorMessage(null);
    setNameInputErrorMessage(null);
    setShowEditDataModal(show);
  };

  const policy = (text) => <PolicyLink>{text}</PolicyLink>;

  if (showModal) {
    return (
      <Modal
        id={id}
        showModal={showModal}
        showHeader={true}
        modalTitle={t("editProfile.title")}
        modalSizeClass="modal-dialog-centered"
        modalBody={
          <>
            <UserDetailsForm
              formID={formID}
              name={editedName}
              email={editedEmail}
              setName={setEditedName}
              setEmail={setEditedEmail}
              handleOnSubmit={handleEditUserData}
              nameInputErrorMessage={nameInputErrorMessage}
              emailInputErrorMessage={emailInputErrorMessage}
              setNameInputErrorMessage={setNameInputErrorMessage}
              setEmailInputErrorMessage={setEmailInputErrorMessage}
            />
            <p>
              {t("editProfile.consentDesc", { policy })}
            </p>
          </>
        }
        modalFooter={
          <button
            type="submit"
            form={formID}
            className={`btn-primary modal-button`}
            disabled={isSubmitDisabled}
          >
            {t("common.update")}
          </button>
        }
        setShowModal={setShowModal}
      />
    );
  }
};

export default EditUserDetailsModal;
