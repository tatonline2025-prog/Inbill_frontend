import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
  ensureAreaPrefixes,
  formatAreaPrefixLabel,
  getAreaPrefixKey,
  getPrimaryAreaPrefix,
} from "@/lib/area-prefix";
import { IUser } from "@/types/user";
import {
  CollectedExportAreaScope,
  filterCollectedExportUsers,
  getCollectedExportAreaOptions,
  getCollectedExportAreaScope,
  getDefaultCollectedExportAreaKeys,
  resolveCollectedExportDefaults,
} from "@/lib/collected-export-areas";
import {
  getCollectedExportDefaults,
  saveCollectedExportDefaults,
  resetCollectedExportDefaults,
} from "@/services/collected-export-defaults.api";

export const FILTER_STATUS = {
  ALL: "all",
  PAID: "collected",
  UNPAID: "not_collected",
};

export const CLOSING_STATUS = {
  ALL: "all",
  TRUE: "true",
  FALSE: "false",
};

interface ExportModalsProps {
  userData: IUser[];
  openExportByUser: boolean;
  selectedExportUser: string;
  setOpenExportByUser: (open: boolean) => void;
  setSelectedExportUser: (userId: string) => void;
  handleExportByUserConfirm: () => Promise<void>;
  openExportCollected: boolean;
  setOpenExportCollected: (open: boolean) => void;
  handleExportCollectedConfirm: (scope?: CollectedExportAreaScope) => Promise<void>;
  openExportModal: boolean;
  setOpenExportModal: (open: boolean) => void;
  handleExportConfirm: () => Promise<void>;
  collectedFromDate: string;
  setCollectedFromDate: (date: string) => void;
  collectedToDate: string;
  setCollectedToDate: (date: string) => void;
  selectedCollectedUsers: string[];
  setSelectedCollectedUsers: (userIds: string[]) => void;
  selectedUsers: string[];
  setSelectedUsers: (userIds: string[]) => void;
  collectedStatus: string;
  setCollectedStatus: (status: string) => void;
  closingStatus: string;
  setClosingStatus: (status: string) => void;
  collectionStatus: string;
  setCollectionStatus: (status: string) => void;
  paymentStatus: string;
  setPaymentStatus: (status: string) => void;
}

export default function ExportModals({
  userData,
  openExportByUser,
  selectedExportUser,
  setOpenExportByUser,
  setSelectedExportUser,
  handleExportByUserConfirm,
  openExportCollected,
  setOpenExportCollected,
  handleExportCollectedConfirm,
  collectedFromDate,
  setCollectedFromDate,
  collectedToDate,
  setCollectedToDate,
  selectedCollectedUsers,
  setSelectedCollectedUsers,
  collectedStatus,
  setCollectedStatus,
  closingStatus,
  setClosingStatus,
  openExportModal,
  setOpenExportModal,
  handleExportConfirm,
  selectedUsers,
  setSelectedUsers,
  collectionStatus,
  setCollectionStatus,
  paymentStatus,
  setPaymentStatus,
}: ExportModalsProps) {
  const [selectedAreaKeys, setSelectedAreaKeys] = useState<string[] | null>(null);
  const [defaultsReady, setDefaultsReady] = useState(false);
  const [defaultsSaving, setDefaultsSaving] = useState(false);
  const [defaultsError, setDefaultsError] = useState("");
  const [defaultsReload, setDefaultsReload] = useState(0);
  const areaOptions = useMemo(() => getCollectedExportAreaOptions(userData), [userData]);
  const defaultAreaKeys = useMemo(() => getDefaultCollectedExportAreaKeys(areaOptions), [areaOptions]);
  const filterAreaKeys = selectedAreaKeys ?? defaultAreaKeys;
  const allAreasSelected = areaOptions.length > 0 && areaOptions.every(([key]) => filterAreaKeys.includes(key));

  useEffect(() => {
    if (!openExportCollected) {
      setSelectedAreaKeys(null);
      setDefaultsReady(false);
      setDefaultsError("");
      return;
    }
    if (!userData.length) return;
    let active = true;
    setDefaultsReady(false);
    setDefaultsError("");
    void getCollectedExportDefaults().then((saved) => {
      if (!active) return;
      const selection = resolveCollectedExportDefaults(userData, areaOptions, saved);
      setSelectedAreaKeys(selection.areaKeys);
      setSelectedCollectedUsers(selection.userIds);
      setDefaultsReady(true);
    }).catch(() => {
      if (active) setDefaultsError("Không tải được mặc định xuất Excel. Hãy thử lại để tránh xuất sai danh sách.");
    });
    return () => { active = false; };
  }, [openExportCollected, userData, areaOptions, setSelectedCollectedUsers, defaultsReload]);

  const filteredUsers = useMemo(() => filterCollectedExportUsers(userData, filterAreaKeys), [filterAreaKeys, userData]);

  const isAllSelected = filteredUsers.length > 0 && filteredUsers.every((user) => selectedCollectedUsers.includes(user._id));
  const defaultsBusy = !defaultsReady || defaultsSaving;

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedCollectedUsers([]);
      return;
    }
    setSelectedCollectedUsers(filteredUsers.map((user) => user._id));
  };

  const selectAreas = (keys: string[]) => {
    setSelectedAreaKeys(keys);
    setSelectedCollectedUsers(filterCollectedExportUsers(userData, keys).map((user) => user._id));
  };

  const handleSaveDefaults = async () => {
    if (defaultsBusy || !filterAreaKeys.length || !selectedCollectedUsers.length) return;
    setDefaultsSaving(true);
    try {
      await saveCollectedExportDefaults({ areaKeys: filterAreaKeys, userIds: selectedCollectedUsers });
      toast.success("Đã lưu mặc định cho tài khoản admin này, dùng lại được trên thiết bị khác.");
    } catch {
      toast.error("Không lưu được mặc định. Lựa chọn hiện tại vẫn giữ nguyên, hãy thử lại.");
    } finally { setDefaultsSaving(false); }
  };

  const handleResetDefaults = async () => {
    if (defaultsBusy) return;
    setDefaultsSaving(true);
    try {
      await resetCollectedExportDefaults();
      const selection = resolveCollectedExportDefaults(userData, areaOptions, null);
      setSelectedAreaKeys(selection.areaKeys);
      setSelectedCollectedUsers(selection.userIds);
      toast.success("Đã khôi phục danh sách 6 người mặc định.");
    } catch {
      toast.error("Không đặt lại được mặc định. Vui lòng thử lại.");
    } finally { setDefaultsSaving(false); }
  };

  return (
    <>
      <Dialog open={openExportByUser} onClose={() => setOpenExportByUser(false)}>
        <DialogTitle>Chọn Người Phụ Trách</DialogTitle>
        <DialogContent sx={{ minWidth: 300 }}>
          <FormControl fullWidth margin="dense">
            <InputLabel>Người phụ trách</InputLabel>
            <Select
              value={selectedExportUser}
              label="Người phụ trách"
              onChange={(event) => setSelectedExportUser(event.target.value)}
            >
              {userData.map((user) => (
                <MenuItem key={user._id} value={user._id}>
                  {user.fullName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenExportByUser(false)}>Huỷ</Button>
          <Button variant="contained" color="success" onClick={handleExportByUserConfirm}>
            Xuất Excel
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openExportCollected} onClose={() => { if (!defaultsSaving) setOpenExportCollected(false); }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ paddingBottom: 0, borderBottom: "1px solid #eee" }}>
          Xuất Excel Hóa Đơn Chọn Lọc
        </DialogTitle>
        <DialogContent sx={{ paddingTop: "16px !important" }}>
          {defaultsError ? (
            <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => setDefaultsReload((value) => value + 1)}>Thử lại</Button>}>
              {defaultsError}
            </Alert>
          ) : !defaultsReady && <Alert severity="info" sx={{ mb: 2 }}>Đang tải danh sách mặc định...</Alert>}
          <div style={{ display: "flex", gap: "16px", marginBottom: "8px", alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <TextField
                label="Từ"
                type="date"
                fullWidth
                margin="dense"
                value={collectedFromDate}
                onChange={(event) => setCollectedFromDate(event.target.value)}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  startAdornment: (
                    <span style={{ color: "#666", fontSize: "0.85rem", whiteSpace: "nowrap", marginRight: 6 }}>
                      00:00
                    </span>
                  ),
                }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <TextField
                label="Đến"
                type="date"
                fullWidth
                margin="dense"
                value={collectedToDate}
                onChange={(event) => setCollectedToDate(event.target.value)}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  startAdornment: (
                    <span style={{ color: "#666", fontSize: "0.85rem", whiteSpace: "nowrap", marginRight: 6 }}>
                      23:59
                    </span>
                  ),
                }}
              />
            </div>
          </div>

          <div style={{ marginTop: "10px", backgroundColor: "#f9f9f9", borderRadius: "8px" }}>
            <FormControl fullWidth margin="dense" size="small" sx={{ marginBottom: "12px" }}>
              <InputLabel shrink>Lọc theo Xã/Phường</InputLabel>
              <Select
                multiple
                displayEmpty
                disabled={defaultsBusy}
                value={filterAreaKeys}
                label="Lọc theo Xã/Phường"
                onChange={(event) => {
                  const value = event.target.value;
                  const keys = typeof value === "string" ? value.split(",") : value;
                  if (keys.includes("SELECT_ALL_AREAS")) return;
                  selectAreas(keys);
                }}
                renderValue={(selected) => {
                  if (selected.length === 0) return "Chọn khu vực";
                  if (allAreasSelected) return "Tất cả khu vực";
                  return areaOptions.filter(([key]) => selected.includes(key)).map(([, entry]) => formatAreaPrefixLabel(entry)).join(", ");
                }}
                MenuProps={{ PaperProps: { sx: { maxHeight: 240 } }, MenuListProps: { dense: true } }}
              >
                <MenuItem value="SELECT_ALL_AREAS" onClick={() => {
                  selectAreas(allAreasSelected ? [] : areaOptions.map(([key]) => key));
                }}>
                  <Checkbox checked={allAreasSelected} indeterminate={!allAreasSelected && filterAreaKeys.length > 0} size="small" />
                  <ListItemText primary={allAreasSelected ? "Bỏ chọn tất cả khu vực" : "Chọn tất cả khu vực"} />
                </MenuItem>
                {areaOptions.map(([value, entry]) => (
                  <MenuItem key={value} value={value}>
                    <Checkbox checked={filterAreaKeys.includes(value)} size="small" />
                    <ListItemText primary={formatAreaPrefixLabel(entry)} />
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText>Có thể chọn nhiều khu vực, kể cả cùng tên nhưng khác tiền tố.</FormHelperText>
            </FormControl>

            <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
              <FormControl fullWidth margin="dense" sx={{ flex: 1 }}>
                <InputLabel shrink={openExportCollected || selectedCollectedUsers.length > 0}>
                  Người phụ trách
                </InputLabel>
                <Select
                  multiple
                  displayEmpty
                  disabled={defaultsBusy}
                  value={selectedCollectedUsers}
                  label="Người phụ trách"
                  onChange={(event) => {
                    const value = event.target.value;
                    const ids = typeof value === "string" ? value.split(",") : value;
                    if (!ids.includes("SELECT_ALL_OPTION")) {
                      setSelectedCollectedUsers(ids);
                    }
                  }}
                  renderValue={(selected) => {
                    if (selected.length === 0) {
                      return <span style={{ color: "#999" }}>Chưa chọn người nào</span>;
                    }
                    if (isAllSelected) {
                      return <strong>Đã chọn tất cả ({selected.length})</strong>;
                    }

                    const names = selected.map((id) => userData.find((user) => user._id === id)?.fullName);
                    return names.length > 3
                      ? `${names.slice(0, 3).join(", ")}... (+${names.length - 3})`
                      : names.join(", ");
                  }}
                >
                  <MenuItem
                    value="SELECT_ALL_OPTION"
                    onClick={handleSelectAll}
                    sx={{ fontWeight: "bold", borderBottom: "1px solid #eee" }}
                  >
                    <Checkbox
                      checked={isAllSelected}
                      indeterminate={
                        selectedCollectedUsers.length > 0 && selectedCollectedUsers.length < filteredUsers.length
                      }
                    />
                    <ListItemText primary={isAllSelected ? "Bỏ chọn tất cả" : "Chọn tất cả danh sách dưới"} />
                  </MenuItem>

                  {filteredUsers.length === 0 ? (
                    <MenuItem disabled>
                      <em style={{ fontSize: 13 }}>Không có người phụ trách ở khu vực này</em>
                    </MenuItem>
                  ) : (
                    filteredUsers.map((user) => (
                      <MenuItem key={user._id} value={user._id}>
                        <Checkbox checked={selectedCollectedUsers.indexOf(user._id) > -1} />
                        <ListItemText
                          primary={user.fullName}
                          secondary={ensureAreaPrefixes(user.areaPrefixes).filter((entry) => filterAreaKeys.includes(getAreaPrefixKey(entry))).map(formatAreaPrefixLabel).join(", ")}
                        />
                      </MenuItem>
                    ))
                  )}
                </Select>
                <FormHelperText>
                  Ban đầu chọn 6 người Lấp Vò/Lai Vung. Bạn có thể đổi lựa chọn rồi bấm “Lưu làm mặc định”.
                </FormHelperText>
              </FormControl>

              <FormControl fullWidth margin="dense" sx={{ flex: 1 }}>
                <InputLabel>Trạng thái hóa đơn</InputLabel>
                <Select
                  value={collectedStatus}
                  label="Trạng thái hóa đơn"
                  onChange={(event) => setCollectedStatus(event.target.value)}
                >
                  <MenuItem value="paid">Đã thu</MenuItem>
                  <MenuItem value="unpaid">Chưa thu</MenuItem>
                  <MenuItem value="closed">Đã đóng cước</MenuItem>
                  <MenuItem value="all">Tất cả</MenuItem>
                </Select>
              </FormControl>
            </div>
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, flexWrap: "wrap", gap: 1 }}>
          <Button size="small" color="inherit" disabled={defaultsBusy} onClick={handleResetDefaults}>Đặt lại 6 người</Button>
          <Button size="small" variant="outlined" disabled={defaultsBusy || !filterAreaKeys.length || !selectedCollectedUsers.length} onClick={handleSaveDefaults}>
            {defaultsSaving ? "Đang lưu..." : "Lưu làm mặc định"}
          </Button>
          <Button disabled={defaultsSaving} onClick={() => setOpenExportCollected(false)}>Huỷ</Button>
          <Button
            variant="contained"
            color="success"
            disabled={defaultsBusy || filterAreaKeys.length === 0 || selectedCollectedUsers.length === 0}
            onClick={() => handleExportCollectedConfirm(getCollectedExportAreaScope(userData, areaOptions, filterAreaKeys))}
          >
            Xuất Excel
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openExportModal} onClose={() => setOpenExportModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: "bold", borderBottom: "1px solid #eee" }}>Xuất Excel toàn bộ</DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Người phụ trách</InputLabel>
              <Select
                multiple
                value={selectedUsers}
                label="Người phụ trách"
                onChange={(event) => {
                  const {
                    target: { value },
                  } = event;
                  setSelectedUsers(typeof value === "string" ? value.split(",") : value);
                }}
                renderValue={(selected) => {
                  if (selected.length === 0) return "Tất cả";
                  return `Đã chọn ${selected.length} người`;
                }}
              >
                {userData.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    <Checkbox checked={selectedUsers.indexOf(user._id) > -1} />
                    <ListItemText primary={user.fullName} secondary={formatAreaPrefixLabel(getPrimaryAreaPrefix(user))} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Trạng thái thu</InputLabel>
              <Select
                value={collectionStatus}
                label="Trạng thái thu"
                onChange={(event) => setCollectionStatus(event.target.value)}
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="paid">Đã thu</MenuItem>
                <MenuItem value="unpaid">Chưa thu</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Đóng cước</InputLabel>
              <Select
                value={paymentStatus}
                label="Đóng cước"
                onChange={(event) => setPaymentStatus(event.target.value)}
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="true">Đã đóng</MenuItem>
                <MenuItem value="false">Chưa đóng</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, bgcolor: "#f9f9f9" }}>
          <Button onClick={() => setOpenExportModal(false)} color="inherit">
            Huỷ
          </Button>
          <Button variant="contained" color="success" onClick={handleExportConfirm}>
            Báo cáo Excel
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
