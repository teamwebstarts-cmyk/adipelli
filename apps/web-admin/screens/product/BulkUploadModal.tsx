import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { Loader2, Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { productService } from '../../services/product';
import { categoryService } from '../../services/category';
import toast from 'react-hot-toast';
import styles from './ProductList.module.css'; // Reuse existing list styles or create new

interface BulkUploadModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export const BulkUploadModal: React.FC<BulkUploadModalProps> = ({ onClose, onSuccess }) => {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [errors, setErrors] = useState<{ row: number; reason: string }[]>([]);
    const [validatedData, setValidatedData] = useState<any[]>([]);

    // File Input Ref
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Download Template
    const handleDownloadTemplate = () => {
        const headers = ['Name', 'Category', 'Brand', 'SKU', 'UPC', 'Description'];

        // 1. Download Blank Template
        const ws = XLSX.utils.aoa_to_sheet([headers]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, "product_upload_template.xlsx");

        // 2. Download Example Template (with dummy data)
        const dummyData = [
            ['Davidoff Signature', 'Cigar', 'Davidoff', 'CGR-001', '123456789001', 'Premium Dominican cigar'],
            ['Arabica Dark Roast', 'Coffee', 'Starbucks', 'COF-001', '123456789002', 'Rich and bold flavor'],
            ['Matte Lipstick', 'Cosmetic', 'MAC', 'CSM-001', '123456789003', 'Long lasting matte finish'],
            ['Energy Drink', 'Drinks', 'Red Bull', 'DRK-001', '123456789004', 'Vitalizes body and mind'],
            ['Bluetooth Headset', 'Electronics', 'Sony', 'ELE-001', '123456789005', 'Noise cancelling with bass'],
            ['Potato Chips', 'Snacks', 'Pringles', 'SNK-001', '123456789006', 'Original flavor'],
            ['Disposable Vape', 'Vape', 'GeekBar', 'VAP-001', '123456789007', 'Tropical fruit flavor'],
            ['Organic Carrots', 'Vegetables', 'FarmFresh', 'VEG-001', '123456789008', 'Fresh and crunchy carrots'],
            ['Espresso Beans', 'Coffee', 'Lavazza', 'COF-002', '123456789009', 'Italian roast'],
            ['Almond Bar', 'Snacks', 'Kind', 'SNK-002', '123456789010', 'Healthy nut bar']
        ];

        const wsExample = XLSX.utils.aoa_to_sheet([headers, ...dummyData]);
        const wbExample = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wbExample, wsExample, "Example Data");

        // Small delay to ensure browser handles both downloads
        setTimeout(() => {
            XLSX.writeFile(wbExample, "product_upload_example_with_data.xlsx");
        }, 500);
    };

    // Handle File Selection
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        // Reset inputs to allow selecting same file again
        e.target.value = '';

        setFile(selectedFile);
        setErrors([]);
        setValidatedData([]);
        setIsProcessing(true);

        try {
            const data = await selectedFile.arrayBuffer();
            const workbook = XLSX.read(data);
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const jsonData: any[] = XLSX.utils.sheet_to_json(sheet);

            // Fetch categories for validation
            // Refresh categories for validation - Fix for Stale Data
            categoryService.resetCache();
            const existingCategories = await categoryService.find();

            // Fix for Whitespace/Case sensitivity
            // Store lowercased and trimmed names for validation
            const categoryNames = new Set(existingCategories.map((c: any) => c.name.trim().toLowerCase()));

            const validRows: any[] = [];
            const validationErrors: { row: number; reason: string }[] = [];

            jsonData.forEach((row, index) => {
                const rowNum = index + 2; // +1 for 0-index, +1 for header
                const name = row['Name'];
                const category = row['Category'];
                const brand = row['Brand'];
                const sku = row['SKU'];
                const upc = row['UPC'];
                const description = row['Description'];
                // Price is optional now, but if provided should be valid? No check needed per current rules unless required.

                if (!name) validationErrors.push({ row: rowNum, reason: "Missing Name" });
                if (!brand) validationErrors.push({ row: rowNum, reason: "Missing Brand" });
                if (!upc || (typeof upc === 'string' && !upc.trim())) validationErrors.push({ row: rowNum, reason: "Missing UPC" });
                // Description is now optional
                // if (!description) validationErrors.push({ row: rowNum, reason: "Missing Description" });

                // SKU is optional in form, but for bulk maybe we want it? 
                // Request said: "add this inside bulk upload shet with validation"
                // Usually SKU is good to have. If optional in form, maybe optional here too?
                // But user said: "check its full flow... add this inside bulk upload shet with validation"
                // "Validation" implies checking it. Let's make it optional if not specified? 
                // Or maybe the user meant "validate checking it"?
                // "add product ad sku input field ... also add this inside bulk upload shet with validation"
                // I will add validation for SKU presence if it's considered important, but given it's optional in Form...
                // Actually, let's treat it as Optional validation (e.g. uniqueness if checks exist, but here we just check presence).
                // Wait, if it's optional in form, it should correspond.
                // But typical bulk upload requires identifiers.
                // Let's assume Optional for now to match Form, or just Check format?
                // "with validation" likely means "make sure it validates if entered" or "validate it exists".
                // I'll make it Optional to match Form, but if entered, maybe validate?
                // Actually, I'll add it to the validRows mapping.
                // If I map it, it will be sent to backend.

                // Let's re-read: "add product ad sku input field ... also add this inside bulk upload shet with validation"
                // It suggests adding it to the sheet.
                // "with validation" -> maybe checking for duplicates? or just required?
                // I'll skip "Required" validation to match Form's optional nature, unless user insists. 
                // But wait, the user said "add this inside bulk upload shet *with validation*".
                // Maybe they WANT it required in bulk?
                // I will leave it as Optional but map it. 
                // Validating existence of column is implicit by reading row['SKU'].

                // Correction: If the user explicitly asked for "validation", they probably want it to be checked.
                // But checking for what?
                // I'll assume they just want it mapped.
                // If I look at the previous code, Description WAS required. User asked to "remove it from bult uplaod".
                // So I will comment out Description validation.

                // Description is now optional
                // if (!description) validationErrors.push({ row: rowNum, reason: "Missing Description" });

                // SKU is required
                if (!sku) validationErrors.push({ row: rowNum, reason: "Missing SKU" });


                if (!category) {
                    validationErrors.push({ row: rowNum, reason: "Missing Category" });
                } else if (!categoryNames.has(category.toString().trim().toLowerCase())) {
                    validationErrors.push({ row: rowNum, reason: `Invalid Category: '${category}'` });
                }

                const hasUpc = upc != null && String(upc).trim() !== '';
                if (name && brand && sku && hasUpc && category && categoryNames.has(category.toString().trim().toLowerCase())) {
                    validRows.push({
                        name,
                        category: category.toString().trim(), // Normalize category to trimmed version
                        brand,
                        description: description || '',
                        sku: sku,
                        upc: String(upc).trim(),
                    });
                }
            });

            setErrors(validationErrors);
            setValidatedData(validRows);

        } catch (error) {
            console.error(error);
            toast.error("Failed to parse file");
        } finally {
            setIsProcessing(false);
        }
    };

    // Upload to Backend
    const handleUpload = async () => {
        if (errors.length > 0 || validatedData.length === 0) return;

        setIsUploading(true);
        try {
            const res = await productService.bulkCreate(validatedData);
            toast.success(`Successfully uploaded ${res.count} products`);
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error("Upload failed", error);
            const msg = error?.response?.data?.message || "Bulk upload failed";
            toast.error(msg);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000
        }}>
            <Card
                title="Bulk Product Upload"
                noPadding
                style={{
                    width: '90%',
                    maxWidth: '600px',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px' }}>

                    {/* Step 1: Template */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
                        <div>
                            <h4 style={{ margin: 0, fontSize: '14px', marginBottom: '4px' }}>1. Download Template</h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Get the format and an example file.</p>
                        </div>
                        <Button size="sm" onClick={handleDownloadTemplate} icon={<FileSpreadsheet size={16} />} style={{ backgroundColor: '#7C3AED', color: 'white', cursor: 'pointer', border: 'none' }}>
                            Download
                        </Button>
                    </div>

                    {/* Step 2: Upload */}
                    <div style={{ border: '2px dashed #e2e8f0', borderRadius: '8px', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                        <Upload size={32} color="#94a3b8" />
                        <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                            {file ? file.name : "Drag and drop or click to upload Excel file"}
                        </p>
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={handleFileChange}
                        />
                        <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isProcessing}>
                            {isProcessing ? "Processing..." : "Select File"}
                        </Button>
                    </div>

                    {/* Styled Instructions - Green/Red Shadow */}
                    <div style={{
                        marginTop: '0px',
                        padding: '16px',
                        borderRadius: '12px',
                        background: '#ffffff',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                        borderLeft: '4px solid #10B981', // Green accent
                        borderRight: '4px solid #EF4444' // Red accent
                    }}>
                        <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
                            Upload Instructions
                        </h4>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '12px' }}>
                            {/* Left: Required */}
                            <div style={{ background: '#ecfdf5', padding: '10px', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                                <strong style={{ color: '#047857', display: 'block', marginBottom: '4px' }}>Required Fields</strong>
                                <ul style={{ margin: 0, paddingLeft: '16px', color: '#065f46' }}>
                                    <li>Name</li>
                                    <li>Brand</li>
                                    <li>SKU</li>
                                    <li>UPC</li>
                                    <li>Category</li>
                                </ul>
                            </div>

                            {/* Right: Notes */}
                            <div style={{ background: '#fef2f2', padding: '10px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                                <strong style={{ color: '#b91c1c', display: 'block', marginBottom: '4px' }}>Important Notes</strong>
                                <ul style={{ margin: 0, paddingLeft: '16px', color: '#991b1b' }}>
                                    <li>Description is <strong>Optional</strong></li>
                                    <li>Use Supported Categories Only</li>
                                </ul>
                            </div>
                        </div>

                        {/* Supported Categories Link */}
                        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #e2e8f0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Supported Categories:</span>
                            <Link to="/category/list?type=product" target="_blank" style={{ fontSize: '12px', color: '#3B82F6', textDecoration: 'none', fontWeight: 500 }}>
                                View All Categories →
                            </Link>
                        </div>
                    </div>

                    {/* Validation Results */}
                    {file && !isProcessing && (
                        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                {errors.length > 0 ? (
                                    <>
                                        <AlertCircle size={20} color="#EF4444" />
                                        <span style={{ fontWeight: 600, color: '#EF4444' }}>Validation Failed ({errors.length} errors)</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle size={20} color="#10B981" />
                                        <span style={{ fontWeight: 600, color: '#10B981' }}>Ready to Upload ({validatedData.length} products)</span>
                                    </>
                                )}
                            </div>

                            {/* Error List */}
                            {errors.length > 0 && (
                                <div style={{ maxHeight: '150px', overflowY: 'auto', background: '#FEF2F2', padding: '12px', borderRadius: '6px' }}>
                                    <table style={{ width: '100%', fontSize: '12px', textAlign: 'left' }}>
                                        <thead>
                                            <tr>
                                                <th style={{ paddingBottom: '8px', color: '#B91C1C' }}>Row</th>
                                                <th style={{ paddingBottom: '8px', color: '#B91C1C' }}>Error</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {errors.map((err, i) => (
                                                <tr key={i}>
                                                    <td style={{ paddingBottom: '4px', color: '#7F1D1D' }}>{err.row}</td>
                                                    <td style={{ paddingBottom: '4px', color: '#7F1D1D' }}>{err.reason}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
                        <Button variant="ghost" onClick={onClose}>Cancel</Button>
                        <Button
                            variant="primary"
                            disabled={!file || errors.length > 0 || isProcessing || isUploading}
                            icon={isUploading ? <Loader2 size={16} className={styles.spinner} /> : undefined}
                            onClick={handleUpload}
                        >
                            {isUploading ? "Uploading..." : "Upload to Database"}
                        </Button>
                    </div>

                </div>
            </Card>
        </div>
    );
};
