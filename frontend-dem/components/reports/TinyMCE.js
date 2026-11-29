import React, { useRef, forwardRef, useImperativeHandle, useEffect } from 'react';
import { Editor } from '@tinymce/tinymce-react';

const TinyMCEEditor = forwardRef(({ value, onChange, placeholder, height = 1600, hideCriteriaEval = false }, ref) => {
    const editorRef = useRef(null);

    useEffect(() => {
        const editor = editorRef.current
        if (!editor) return

        const doc = editor.getDoc?.()
        if (!doc?.head) return

        const styleId = 'tinymce-hide-criteria-eval'
        const existing = doc.getElementById(styleId)

        if (hideCriteriaEval) {
            if (existing) return
            const styleEl = doc.createElement('style')
            styleEl.id = styleId
            styleEl.type = 'text/css'
            styleEl.appendChild(doc.createTextNode('[data-criteria-eval="true"] { display: none !important; }'))
            doc.head.appendChild(styleEl)
            return
        }

        if (existing) existing.remove()
    }, [hideCriteriaEval])

    const isInCriteriaHint = (node) => {
        let cur = node
        while (cur) {
            if (cur.nodeType === 1 && cur.getAttribute && cur.getAttribute('data-criteria-hint') === 'true') {
                return true
            }
            cur = cur.parentNode
        }
        return false
    }

    const getPrevNode = (node, root) => {
        if (!node) return null
        if (node.previousSibling) {
            let n = node.previousSibling
            while (n && n.lastChild) n = n.lastChild
            return n
        }
        if (node.parentNode && node.parentNode !== root) {
            return getPrevNode(node.parentNode, root)
        }
        return null
    }

    const getNextNode = (node, root) => {
        if (!node) return null
        if (node.nextSibling) {
            let n = node.nextSibling
            while (n && n.firstChild) n = n.firstChild
            return n
        }
        if (node.parentNode && node.parentNode !== root) {
            return getNextNode(node.parentNode, root)
        }
        return null
    }

    useImperativeHandle(ref, () => ({
        getContent: () => {
            return editorRef.current ? editorRef.current.getContent() : '';
        },

        setContent: (content) => {
            if (editorRef.current) {
                editorRef.current.setContent(content);
            }
        },
        insertHTML: (html) => {
            if (editorRef.current) {
                editorRef.current.insertContent(html);
                return true;
            }
            return false;
        },
        insertEvidenceLink: ({ id, code }) => {
            if (editorRef.current && code) {
                const safeId = id || '';
                const href = safeId ? `/public/evidences/id-${encodeURIComponent(safeId)}` : '#';
                const content = `&nbsp;<a href="${href}" class="evidence-link" data-id="${safeId}" data-code="${code}" style="text-decoration: none; color: inherit; cursor: pointer;">[${code}]</a>&nbsp;`;
                editorRef.current.insertContent(content);
                return true;
            }
            return false;
        },
        focus: () => {
            if (editorRef.current) {
                editorRef.current.focus();
            }
        }
    }));

    return (
        <div className="tinymce-wrapper border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white dark:bg-slate-900" style={{ height: '1600px !important', minHeight: '1600px !important' }}>
            <Editor
                onInit={(evt, editor) => editorRef.current = editor}
                tinymceScriptSrc="https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.2/tinymce.min.js"
                value={value}
                onEditorChange={(content) => onChange(content)}
                init={{
                    height: 1600,
                    min_height: 1600,
                    menubar: true,
                    relative_urls: false,
                    remove_script_host: true,
                    convert_urls: false,
                    setup: (editor) => {
                        editor.on('keydown', (e) => {
                            if (e.key !== 'Backspace' && e.key !== 'Delete') return

                            const rng = editor.selection.getRng()
                            const root = editor.getBody()
                            if (!root) return

                            if (!rng.collapsed) {
                                const tmp = document.createElement('div')
                                tmp.appendChild(rng.cloneContents())
                                if (tmp.querySelector('[data-criteria-hint="true"]')) {
                                    e.preventDefault()
                                    e.stopPropagation()
                                }
                                return
                            }

                            const startContainer = rng.startContainer
                            const startOffset = rng.startOffset

                            if (isInCriteriaHint(startContainer)) {
                                e.preventDefault()
                                e.stopPropagation()
                                return
                            }

                            if (e.key === 'Backspace') {
                                if (startContainer.nodeType === 3) {
                                    if (startOffset > 0) return
                                    const prev = getPrevNode(startContainer, root)
                                    if (isInCriteriaHint(prev)) {
                                        e.preventDefault()
                                        e.stopPropagation()
                                    }
                                    return
                                }

                                if (startContainer.nodeType === 1) {
                                    if (startOffset > 0) {
                                        let n = startContainer.childNodes[startOffset - 1]
                                        while (n && n.lastChild) n = n.lastChild
                                        if (isInCriteriaHint(n)) {
                                            e.preventDefault()
                                            e.stopPropagation()
                                        }
                                        return
                                    }
                                    const prev = getPrevNode(startContainer, root)
                                    if (isInCriteriaHint(prev)) {
                                        e.preventDefault()
                                        e.stopPropagation()
                                    }
                                }

                                return
                            }

                            if (e.key === 'Delete') {
                                if (startContainer.nodeType === 3) {
                                    if (startOffset < startContainer.data.length) return
                                    const next = getNextNode(startContainer, root)
                                    if (isInCriteriaHint(next)) {
                                        e.preventDefault()
                                        e.stopPropagation()
                                    }
                                    return
                                }

                                if (startContainer.nodeType === 1) {
                                    if (startOffset < startContainer.childNodes.length) {
                                        let n = startContainer.childNodes[startOffset]
                                        while (n && n.firstChild) n = n.firstChild
                                        if (isInCriteriaHint(n)) {
                                            e.preventDefault()
                                            e.stopPropagation()
                                        }
                                        return
                                    }
                                    const next = getNextNode(startContainer, root)
                                    if (isInCriteriaHint(next)) {
                                        e.preventDefault()
                                        e.stopPropagation()
                                    }
                                }
                            }
                        })
                    },
                    plugins: [
                        'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
                        'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                        'insertdatetime', 'media', 'table', 'help', 'wordcount', 'directionality'
                    ],
                    toolbar: 'undo redo | blocks fontfamily fontsize | ' +
                        'bold italic underline strikethrough | alignleft aligncenter ' +
                        'alignright alignjustify | bullist numlist outdent indent | ' +
                        'table link image media | removeformat | help',
                    content_style: `
                        body { font-family: 'Times New Roman', Times, serif; font-size: 14pt; line-height: 1.5; color: #000; }
                        .evidence-link { background-color: transparent; }
                        p { margin-bottom: 1em; }
                        [data-criteria-eval="true"] { margin-left: 0 !important; padding-left: 0 !important; text-indent: 0 !important; }
                        [data-criteria-answer="true"] { margin-left: 0 !important; padding-left: 0 !important; text-indent: 0 !important; }
                    `,
                    placeholder: placeholder,
                    width: '100%',
                    promotion: false,
                    branding: false,
                    statusbar: true,
                    resize: true,
                    font_family_formats: 'Andale Mono=andale mono,times; Arial=arial,helvetica,sans-serif; Arial Black=arial black,avant garde; Book Antiqua=book antiqua,palatino; Comic Sans MS=comic sans ms,sans-serif; Courier New=courier new,courier; Georgia=georgia,palatino; Helvetica=helvetica; Impact=impact,chicago; Symbol=symbol; Tahoma=tahoma,arial,helvetica,sans-serif; Terminal=terminal,monaco; Times New Roman=times new roman,times; Trebuchet MS=trebuchet ms,geneva; Verdana=verdana,geneva; Webdings=webdings; Wingdings=wingdings,zapf dingbats',
                    font_size_formats: '8pt 10pt 11pt 12pt 13pt 14pt 16pt 18pt 24pt 36pt',
                }}
            />
        </div>
    );
});

TinyMCEEditor.displayName = 'TinyMCEEditor';

export default TinyMCEEditor;