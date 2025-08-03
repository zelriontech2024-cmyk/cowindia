import React, { useCallback, useMemo, useState } from "react";
import { Box, Button, Typography, styled, Alert, Snackbar } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { useTranslation } from "react-i18next";

const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3MB
const SNACKBAR_DURATION = 3000;
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/jpg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const StyledButton = styled(Button)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
  color: "#fff",
  "&:hover": {
    backgroundColor: theme.palette.primary.dark,
  },
  "&:disabled": {
    backgroundColor: theme.palette.action.disabledBackground,
    color: theme.palette.action.disabled,
  },
}));

const UploadBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius * 2,
  boxShadow: theme.shadows[1],
  backgroundColor: "#f9f9f9",
  transition: "all 0.3s ease",
  "&:hover": {
    boxShadow: theme.shadows[3],
  },
  marginBottom: theme.spacing(2),
}));

const StatusTypography = styled(Typography)(({ theme, status }) => ({
  marginBottom: theme.spacing(2),
  color: status === "required" ? theme.palette.error.main : theme.palette.success.main,
  fontWeight: "bold",
  transition: "color 0.3s ease",
}));

const ErrorMessages = {
  NO_FILE: "no_doc",
  FILE_SIZE: "max_upload_limit",
  FILE_TYPE: "invalid_file_type",
  UPLOAD_FAILED: "failed_upload_doc",
};

const DocumentUploader = ({ fieldKey, optionKey, onFileBlob, uploadStatus }) => {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success"
  });

  const inputId = useMemo(
    () => `file-upload-${optionKey}-${fieldKey}`,
    [optionKey, fieldKey]
  );

  const showNotification = useCallback((message, severity = "success") => {
    setNotification({
      open: true,
      message: t(message),
      severity
    });
  }, [t]);

  const validateFile = useCallback((file) => {
    if (!file) {
      throw new Error(ErrorMessages.NO_FILE);
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error(ErrorMessages.FILE_SIZE);
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new Error(ErrorMessages.FILE_TYPE);
    }

    return true;
  }, []);

  const handleFileChange = useCallback(async (event) => {
    const file = event.target.files[0];
    setIsUploading(true);

    try {
      validateFile(file);

      const fileBlob = new Blob([file], { type: file.type });
      await onFileBlob(optionKey, fieldKey, fileBlob);

      showNotification("doc_upload_success");
      event.target.value = "";
    } catch (error) {
      console.error("File upload error:", error);
      showNotification(error.message || ErrorMessages.UPLOAD_FAILED, "error");
    } finally {
      setIsUploading(false);
    }
  }, [optionKey, fieldKey, onFileBlob, validateFile, showNotification]);

  const handleNotificationClose = useCallback(() => {
    setNotification(prev => ({ ...prev, open: false }));
  }, []);

  return (
    <>
      <UploadBox>
        <Typography variant="h6" gutterBottom>
          {t(fieldKey)}
        </Typography>

        <StatusTypography
          variant="body2"
          status={uploadStatus}
        >
          {t(uploadStatus === "required" ? "upload_required" : "upload_successful")}
        </StatusTypography>

        <label htmlFor={inputId}>
          <StyledButton
            component="span"
            variant="contained"
            startIcon={<CloudUploadIcon />}
            disabled={isUploading}
          >
            {isUploading ? t("uploading") : t("upload_Options")}
          </StyledButton>

          <input
            id={inputId}
            type="file"
            accept={ALLOWED_MIME_TYPES.join(",")}
            style={{ display: "none" }}
            onChange={handleFileChange}
            disabled={isUploading}
          />
        </label>

        {/* <Typography
          variant="caption"
          display="block"
          sx={{ mt: 1, color: "text.secondary" }}
        >
          {`${t("max_file_size")}  size: "3MB"` }
        </Typography> */}
      </UploadBox>

      <Snackbar
        open={notification.open}
        autoHideDuration={SNACKBAR_DURATION}
        onClose={handleNotificationClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleNotificationClose}
          severity={notification.severity}
          variant="filled"
          elevation={6}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </>
  );
};

DocumentUploader.defaultProps = {
  uploadStatus: "required"
};

export default React.memo(DocumentUploader);