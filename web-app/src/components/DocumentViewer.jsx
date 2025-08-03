import React, { useState, useEffect, useCallback, memo } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Tooltip,
  Paper,
} from "@mui/material";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslation } from "react-i18next";

const WINDOW_FEATURES = "noopener,noreferrer";

const NoDocuments = memo(() => {
  const { t } = useTranslation();

  return (
    <Box sx={{ maxWidth: "md", mx: "auto", mt: 2 }}>
      <Alert
        severity="warning"
        icon={<InfoOutlinedIcon />}
        sx={{
          display: "flex",
          alignItems: "center",
          "& .MuiAlert-message": {
            flex: 1,
            textAlign: "center"
          }
        }}
      >
        {t("no_doc_available")}
      </Alert>
    </Box>
  );
});

NoDocuments.displayName = 'NoDocuments';

const DocumentHeader = memo(() => {
  const { t } = useTranslation();

  return (
    <CardHeader
      title={
        <Typography variant="h6" align="center" gutterBottom>
          {t("view_doc")}
        </Typography>
      }
      subheader={
        <Typography variant="body2" color="text.secondary" align="center">
          {t("click_to_open_docs")}
        </Typography>
      }
    />
  );
});

DocumentHeader.displayName = 'DocumentHeader';

const DocumentItem = memo(({ url, index, loadingIndex, onOpenDocument }) => {
  const { t } = useTranslation();
  const isLoading = loadingIndex === index;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transition: "background-color 0.2s",
        "&:hover": {
          backgroundColor: "action.hover",
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <ArticleOutlinedIcon color="primary" />
        <Typography variant="body1">
          {t(`document${index + 1}`)}
        </Typography>
      </Box>

      <Tooltip title={t("open_doc_tab")} arrow>
        <span>
          <Button
            variant="outlined"
            size="small"
            color="primary"
            onClick={() => onOpenDocument(url, index)}
            disabled={isLoading}
            startIcon={
              isLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <OpenInNewIcon />
              )
            }
            sx={{
              minWidth: 100,
              "&:hover": {
                backgroundColor: "primary.light",
                color: "primary.contrastText",
              },
            }}
          >
            {isLoading ? t("loading") : t("open")}
          </Button>
        </span>
      </Tooltip>
    </Paper>
  );
});

DocumentItem.displayName = 'DocumentItem';

const DocumentViewer = ({ documentUrls = [] }) => {
  const [loadingIndex, setLoadingIndex] = useState(null);
  const [error, setError] = useState(null);

  const openDocument = useCallback((url, index) => {
    if (!url) {
      setError(new Error("Invalid document URL"));
      return;
    }

    try {
      setLoadingIndex(index);
      const newWindow = window.open(url, "_blank", WINDOW_FEATURES);

      if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
        throw new Error("Popup blocked or failed to open");
      }
    } catch (err) {
      setError(err);
      console.error("Error opening document:", err);
    }
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setLoadingIndex(null);
        setError(null);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (!documentUrls?.length) {
    return <NoDocuments />;
  }

  return (
    <Box sx={{ position: "relative" }}>
      {error && (
        <Alert
          severity="error"
          sx={{
            position: "absolute",
            top: -20,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1,
          }}
          onClose={() => setError(null)}
        >
          {error.message}
        </Alert>
      )}

      <Card
        sx={{
          maxWidth: "lg",
          mx: "auto",
          mt: 2,
          boxShadow: 2,
          backgroundColor: "background.paper"
        }}
      >
        <DocumentHeader />
        <CardContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {documentUrls.map((url, index) => (
              <DocumentItem
                key={`doc-${index}`}
                url={url}
                index={index}
                loadingIndex={loadingIndex}
                onOpenDocument={openDocument}
              />
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default memo(DocumentViewer);